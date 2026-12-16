(function(root){
  'use strict';
  const introHtml=`<section class="study-introduction" aria-labelledby="studyTitle">
    <p class="section-kicker">Invitation to participate</p>
    <h1 id="studyTitle">Sustainability of standalone solar PV projects in Malawi</h1>
    <p class="lead">You are invited to participate in a PhD study on the sustainability of standalone solar photovoltaic (PV) projects in Malawi, conducted by Chifundo Tenthani. Your experience will help identify what enables these projects to deliver reliable, lasting benefits.</p>
    <p>The study aims to identify the relative importance of technical, financial, social, organisational, environmental and policy factors. Your judgements will help develop a framework for assessing project sustainability.</p>
    <div class="researcher-card"><div><span class="researcher-label">Study researcher</span><strong>Chifundo Tenthani</strong><span>Malawi University of Business and Applied Sciences (MUBAS)</span></div><div class="researcher-contacts"><a href="mailto:ctenthani@mubas.ac.mw">ctenthani@mubas.ac.mw</a><span>Phone / WhatsApp: <a href="tel:+265888381177">+265 888 381 177</a></span><a href="https://wa.me/265888381177" target="_blank" rel="noopener noreferrer">Message on WhatsApp</a></div></div>
    <h2>What you will do</h2>
    <p>This questionnaire uses the Analytic Hierarchy Process (AHP), a method of comparing two factors at a time to understand which matters more. Simply choose the factor you consider more important and by how much. No prior knowledge of the method or calculations is needed. A typical selection takes about 10–15 minutes. Your completion estimate updates when you choose sections that match your expertise; you may take longer if you choose to review your answers.</p>
    <p class="study-participation">All data collected through this questionnaire will be used solely for academic purposes as part of this PhD study. Participation is voluntary. You may stop before submitting. Please do not enter your name. Your answers are recorded under an automatically generated respondent code and will be analysed in aggregate for research. If you use a personal invitation link, the researcher can match your respondent code to a separate contact register to see that you have responded and avoid further reminders. Your name and email are not included in questionnaire answers. The questionnaire is confidential, rather than anonymous to the researcher. For questions about the study, contact the researcher by email, phone or WhatsApp using the details above.</p>
  </section>`;
  const api={introHtml};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else {root.StudyInformation=api;document.querySelectorAll('[data-study-introduction]').forEach(el=>{el.innerHTML=introHtml;});}
})(typeof window!=='undefined'?window:globalThis);
