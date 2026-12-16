const {initializeApp}=require('firebase-admin/app');
const {FieldValue,getFirestore}=require('firebase-admin/firestore');
const {HttpsError,onCall}=require('firebase-functions/v2/https');

initializeApp();
const db=getFirestore();

function wibDate(date=new Date()){
  const parts=new Intl.DateTimeFormat('en-US',{
    timeZone:'Asia/Jakarta',
    year:'numeric',
    month:'2-digit',
    day:'2-digit'
  }).formatToParts(date);
  const get=type=>parts.find(part=>part.type===type).value;
  return get('year')+'-'+get('month')+'-'+get('day');
}

function isRecentDate(value,today){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const submitted=new Date(value+'T00:00:00.000Z');
  if(Number.isNaN(submitted.getTime())||submitted.toISOString().slice(0,10)!==value)return false;
  const latest=new Date(today+'T00:00:00.000Z');
  const earliest=new Date(latest);
  earliest.setUTCDate(earliest.getUTCDate()-7);
  return submitted>=earliest&&submitted<=latest;
}

exports.getDailyLeaderboard=onCall({region:'asia-southeast1'},async request=>{
  if(!request.auth)throw new HttpsError('unauthenticated','Sign in is required.');
  const date=wibDate();
  const snapshot=await db.collection('dailyScores').doc(date).collection('entries')
    .orderBy('score','desc').limit(10).get();
  return {
    date,
    entries:snapshot.docs.map(doc=>({
      name:doc.get('name'),
      score:doc.get('score')
    }))
  };
});

exports.submitDailyScore=onCall({region:'asia-southeast1'},async request=>{
  if(!request.auth)throw new HttpsError('unauthenticated','Sign in is required.');
  const {name,score,date}=request.data||{};
  if(typeof name!=='string'||! /^[\p{L}\p{M}\p{N}_. -]{1,20}$/u.test(name.trim())){
    throw new HttpsError('invalid-argument','Nama harus 1–20 karakter: huruf, angka, spasi, titik, _ atau -.');
  }
  if(!Number.isInteger(score)||score<0||score>1000000){
    throw new HttpsError('invalid-argument','Skor tidak valid.');
  }
  const today=wibDate();
  if(!isRecentDate(date,today)){
    throw new HttpsError('invalid-argument','Skor offline hanya dapat disinkronkan hingga 7 hari.');
  }

  const ref=db.collection('dailyScores').doc(date).collection('entries').doc(request.auth.uid);
  await db.runTransaction(async transaction=>{
    const snapshot=await transaction.get(ref);
    if(!snapshot.exists||score>snapshot.get('score')){
      transaction.set(ref,{name:name.trim(),score,createdAt:FieldValue.serverTimestamp()});
    }else if(name.trim()!==snapshot.get('name')){
      transaction.update(ref,{name:name.trim()});
    }
  });
  return {ok:true,date};
});
