(function(){
'use strict';
const config=window.DINO_FIREBASE_CONFIG;
const configured=Boolean(config&&config.apiKey&&config.authDomain&&config.projectId&&config.appId);
window.dinoCloudConfigured=configured;
let connecting;

function todayWib(){
  const parts=new Intl.DateTimeFormat('en-US',{
    timeZone:'Asia/Jakarta',
    year:'numeric',
    month:'2-digit',
    day:'2-digit'
  }).formatToParts(new Date());
  const get=type=>parts.find(part=>part.type===type).value;
  return get('year')+'-'+get('month')+'-'+get('day');
}

async function connect(){
  if(!configured||!navigator.onLine||window.dinoLeaderboardCloud)return;
  if(connecting)return connecting;
  connecting=(async()=>{
    const version='11.0.0';
    const [appSdk,authSdk,firestoreSdk]=await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${version}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${version}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${version}/firebase-firestore.js`)
    ]);
    const app=appSdk.getApps().length?appSdk.getApp():appSdk.initializeApp(config);
    const auth=authSdk.getAuth(app);
    if(!auth.currentUser)await authSdk.signInAnonymously(auth);
    const user=auth.currentUser;
    if(!user)throw new Error('Firebase Anonymous Authentication tidak menghasilkan pengguna.');
    const db=firestoreSdk.getFirestore(app);
    window.dinoLeaderboardCloud={
      getDailyLeaderboard:async()=>{
        const date=todayWib();
        const scores=firestoreSdk.collection(db,'dailyScores',date,'entries');
        const result=await firestoreSdk.getDocs(firestoreSdk.query(
          scores,
          firestoreSdk.orderBy('score','desc'),
          firestoreSdk.limit(10)
        ));
        return {
          date,
          entries:result.docs.map(item=>({
            name:item.get('name'),
            score:item.get('score')
          }))
        };
      },
      submitScore:async entry=>{
        const {date,name,score}=entry||{};
        if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||
           typeof name!=='string'||!/^[\p{L}\p{M}\p{N}_. -]{1,20}$/u.test(name.trim())||
           !Number.isInteger(score)||score<0||score>1000000){
          throw new Error('Data skor tidak valid.');
        }
        const reference=firestoreSdk.doc(db,'dailyScores',date,'entries',user.uid);
        await firestoreSdk.runTransaction(db,async transaction=>{
          const current=await transaction.get(reference);
          const previous=current.exists()?current.data():null;
          const best=previous&&Number.isInteger(previous.score)
            ?Math.max(previous.score,score)
            :score;
          if(!previous||best!==previous.score||name!==previous.name){
            transaction.set(reference,{
              name:name.trim(),
              score:best,
              createdAt:firestoreSdk.serverTimestamp()
            });
          }
        });
        return {ok:true,date};
      }
    };
  })();
  try{await connecting;}
  finally{connecting=null;}
}

async function announceReady(){
  try{await connect();}
  catch(error){console.error('Firebase leaderboard belum dapat dihubungkan:',error);}
  window.dispatchEvent(new Event('dino-cloud-ready'));
}

window.addEventListener('online',announceReady);
announceReady();
})();
