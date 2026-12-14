(function(root){
  'use strict';
  const RI={3:.58,4:.90,5:1.12,6:1.24};
  function matrixStats(matrix){
    const n=matrix.length;
    if(n<2||n>6||matrix.some((row,i)=>row.length!==n||row.some((v,j)=>!Number.isFinite(v)||v<=0||Math.abs(v*matrix[j]?.[i]-1)>1e-8||(i===j&&Math.abs(v-1)>1e-8))))throw Error('A complete positive reciprocal matrix is required.');
    // Keep the instrument's geometric-mean priorities; calculate Saaty's CR
    // from the actual Perron eigenvalue, not an approximation using GM weights.
    const logs=matrix.map(row=>row.reduce((s,v)=>s+Math.log(v),0)/n);
    const gm=logs.map(Math.exp),sum=gm.reduce((s,v)=>s+v,0),weights=gm.map(v=>v/sum);
    let vector=Array(n).fill(1/n),converged=false;
    for(let iteration=0;iteration<10000;iteration++){
      const product=matrix.map(row=>row.reduce((s,v,j)=>s+v*vector[j],0));
      const total=product.reduce((s,v)=>s+v,0),next=product.map(v=>v/total);
      const difference=Math.max(...next.map((v,i)=>Math.abs(v-vector[i])));
      vector=next;if(difference<1e-13){converged=true;break;}
    }
    if(!converged)throw Error('Consistency calculation did not converge.');
    const product=matrix.map(row=>row.reduce((s,v,j)=>s+v*vector[j],0));
    const lambdaMax=product.reduce((s,v,i)=>s+v/vector[i],0)/n;
    const ci=Math.max(0,(lambdaMax-n)/(n-1)),cr=n<=2?0:ci/RI[n];
    return {weights,lambdaMax,lmax:lambdaMax,ci,cr};
  }
  function triads(matrix){
    const result=[],n=matrix.length;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){
      const ab=matrix[i][j],bc=matrix[j][k],ac=matrix[i][k];
      if([ab,bc,ac].every(v=>Number.isFinite(v)&&v>0)){
        const implied=ab*bc,factor=Math.max(implied/ac,ac/implied);
        result.push({i,j,k,ab,bc,ac,implied,factor});
      }
    }
    return result.sort((a,b)=>b.factor-a.factor||a.i-b.i||a.j-b.j||a.k-b.k);
  }
  const api={matrixStats,triads};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.AHPConsistency=api;
})(typeof window!=='undefined'?window:globalThis);
