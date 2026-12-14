(function(root){
  'use strict';
  const introHtml=`<section class="study-introduction" aria-labelledby="studyTitle">
    <p class="section-kicker">Invitation to participate</p>
    <h1 id="studyTitle">Sustainability of standalone solar PV projects in Malawi</h1>
    <p class="lead">You are invited to share your experience of what helps standalone solar photovoltaic (PV) projects deliver reliable, lasting benefits in Malawi.</p>
    <p>The study aims to identify the relative importance of technical, financial, social, organisational, environmental and policy factors. Your judgements will help develop a framework for assessing project sustainability.</p>
    <div class="researcher-card"><div><span class="researcher-label">Study researcher</span><strong>Chifundo Tenthani</strong><span>Malawi University of Business and Applied Sciences (MUBAS)</span></div><div class="researcher-contacts"><a href="mailto:ctenthani@mubas.ac.mw">ctenthani@mubas.ac.mw</a><span>Phone / WhatsApp: <a href="tel:+265888381177">+265 888 381 177</a></span><a href="https://wa.me/265888381177" target="_blank" rel="noopener noreferrer">Message on WhatsApp</a></div></div>
    <h2>What you will do</h2>
    <p>Compare two factors at a time and choose which matters more, and by how much. You will answer the sections assigned to your stakeholder group. No previous knowledge of AHP or calculations is needed. Allow approximately 10–20 minutes; your group’s estimate appears when you select it below.</p>
    <p class="study-participation">Participation is voluntary. You may stop before submitting. Please do not enter your name. Your answers are recorded under an automatically generated respondent code and will be analysed in aggregate for research. For questions about the study, contact the researcher by email, phone or WhatsApp using the details above.</p>
  </section>`;
  const api={introHtml};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else {root.StudyInformation=api;document.querySelectorAll('[data-study-introduction]').forEach(el=>{el.innerHTML=introHtml;});}
})(typeof window!=='undefined'?window:globalThis);
