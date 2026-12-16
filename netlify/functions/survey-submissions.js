"use strict";

const API_ROOT = "https://api.netlify.com/api/v1";
const FORM_NAME = process.env.NETLIFY_FORM_NAME || "ahp-survey";

function response(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
    },
    body: JSON.stringify(payload),
  };
}

const {ownerUser}=require("./lib/owner-auth.cjs");

async function apiFetch(path, token, options = {}) {
  const result = await fetch(`${API_ROOT}${path}`, {
    method: options.method || "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...(options.headers || {}) },
    body: options.body,
  });
  if (!result.ok) {
    const detail = await result.text();
    throw new Error(`Netlify API returned ${result.status}${detail ? `: ${detail.slice(0, 180)}` : ""}`);
  }
  if (result.status === 204) return null;
  const text = await result.text();
  return text ? JSON.parse(text) : null;
}

async function findForm(siteId, token) {
  const forms = await apiFetch(`/sites/${encodeURIComponent(siteId)}/forms`, token);
  return forms.find(item => item.name === FORM_NAME) || null;
}

async function deleteSubmissionState(formId, token, state) {
  let deleted = 0;
  for (let pass = 0; pass < 20; pass += 1) {
    const stateQuery = state ? `&state=${encodeURIComponent(state)}` : "";
    const batch = await apiFetch(`/forms/${encodeURIComponent(formId)}/submissions?per_page=100&page=1${stateQuery}`, token);
    if (!batch.length) return deleted;
    for (let start = 0; start < batch.length; start += 10) {
      const group = batch.slice(start, start + 10);
      await Promise.all(group.map(item => apiFetch(`/submissions/${encodeURIComponent(item.id)}`, token, { method: "DELETE" })));
      deleted += group.length;
    }
  }
  throw new Error(`Deletion stopped after ${deleted} submissions. Run the clear action again to remove any remaining records.`);
}

async function deleteAllSubmissions(formId, token) {
  const verified = await deleteSubmissionState(formId, token, "");
  const spam = await deleteSubmissionState(formId, token, "spam");
  return { verified, spam, total: verified + spam };
}

exports.handler = async function handler(event, context) {
  if (!["GET", "DELETE"].includes(event.httpMethod)) return response(405, { error: "Method not allowed." });
  if (!await ownerUser(event,context)) return response(403, { error: "Owner access is required." });

  const token = process.env.NETLIFY_ACCESS_TOKEN;
  const siteId = process.env.NETLIFY_SITE_ID;
  if (!token || !siteId) {
    return response(503, {
      error: "The live dashboard is not configured.",
      setup: "Add NETLIFY_ACCESS_TOKEN and NETLIFY_SITE_ID to the site's environment variables, then redeploy.",
    });
  }

  try {
    const form = await findForm(siteId, token);
    if (!form) return response(404, { error: `No Netlify Form named ${FORM_NAME} was found.` });

    if (event.httpMethod === "DELETE") {
      let body = {};
      try { body = JSON.parse(event.body || "{}"); } catch (_) { return response(400, { error: "Invalid confirmation request." }); }
      if (body.ids !== undefined) {
        if (!Array.isArray(body.ids) || !body.ids.length || body.ids.length > 100 || body.ids.some(id => typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id))) return response(400, { error: "Select between 1 and 100 valid responses." });
        const ids = [...new Set(body.ids)];
        if (body.confirmation !== 'DELETE SELECTED ' + ids.length) return response(400, { error: "Selected response confirmation does not match." });
        // Netlify exposes form-scoped lists and DELETE, not GET /submissions/:id.
        // Establish membership from this form before deleting any selected target.
        const remaining = new Set(ids);
        for (const state of ['', 'spam']) {
          for (let page=1; page<=100 && remaining.size; page++) {
            const batch=await apiFetch('/forms/'+encodeURIComponent(form.id)+'/submissions?per_page=100&page='+page+(state?'&state=spam':''),token);
            batch.forEach(item=>remaining.delete(item.id));
            if(batch.length<100)break;
          }
          if(!remaining.size)break;
        }
        if(remaining.size)return response(403,{error:'A selected response is no longer available in this survey. Refresh the response list and try again.'});
        if(body.dryRun===true)return response(200,{validated:ids.length,ids});
        const deletedIds = [];
        for (const id of ids) {
          try { await apiFetch('/submissions/' + encodeURIComponent(id), token, { method: 'DELETE' }); deletedIds.push(id); }
          catch (_) { return response(502, { error: "Some selected responses could not be deleted. Refresh before retrying.", deletedIds }); }
        }
        return response(200, { deleted: deletedIds.length, deletedIds });
      }
      if (body.confirmation !== "CLEAR ALL DATA") {
        return response(400, { error: "Type CLEAR ALL DATA to confirm permanent deletion." });
      }
      const deleted = await deleteAllSubmissions(form.id, token);
      return response(200, {
        form: { id: form.id, name: form.name },
        deleted: deleted.total,
        deletedVerified: deleted.verified,
        deletedSpam: deleted.spam,
        clearedAt: new Date().toISOString(),
      });
    }

    const submissions = [];
    const perPage = 100;
    for (let page = 1; page <= 10; page += 1) {
      const batch = await apiFetch(`/forms/${encodeURIComponent(form.id)}/submissions?per_page=${perPage}&page=${page}`, token);
      submissions.push(...batch);
      if (batch.length < perPage) break;
    }

    return response(200, {
      form: { id: form.id, name: form.name },
      retrievedAt: new Date().toISOString(),
      truncated: submissions.length === 1000,
      submissions: submissions.map(item => ({
        id: item.id,
        created_at: item.created_at,
        data: item.data || {},
      })),
    });
  } catch (error) {
    return response(502, { error: "Netlify submissions could not be retrieved.", detail: error.message });
  }
};
