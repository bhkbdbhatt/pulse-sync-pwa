import {translate,type Language,type CopyKey} from './spanda-i18n.js';
export type Tradition='gita'|'upanishads'|'yoga'|'shaiva'|'jain'|'buddhist';
type Text=[string,string,string];
type Entry=[string,Tradition,string,string,string,Text,Text,Text];
const rows:Entry[]=[
 [
  "samatva",
  "gita",
  "समत्व",
  "Bhagavad Gita 2.48",
  "https://heritage.iitk.ac.in/SBG/2.48",
  [
   "Equanimity",
   "समभाव",
   "સમભાવ"
  ],
  [
   "Krishna teaches action with steadiness in success and failure, without attachment.",
   "कृष्ण सफलता और असफलता में समभाव रखकर आसक्ति रहित कर्म सिखाते हैं।",
   "કૃષ્ણ સફળતા અને નિષ્ફળતામાં સમભાવ રાખીને આસક્તિ વિના કર્મ શીખવે છે."
  ],
  [
   "Recall a small success and setback. Notice your reactions without judging them.",
   "एक छोटी सफलता और असफलता याद करें। अपनी प्रतिक्रिया को बिना निर्णय देखें।",
   "એક નાની સફળતા અને નિષ્ફળતા યાદ કરો. નિર્ણય કર્યા વિના પ્રતિક્રિયા નોંધો."
  ]
 ],
 [
  "karma",
  "gita",
  "कर्म",
  "Bhagavad Gita 2.47",
  "https://heritage.iitk.ac.in/SBG/2.47",
  [
   "Action and its fruits",
   "कर्म और फल",
   "કર્મ અને ફળ"
  ],
  [
   "The verse distinguishes acting from attachment to its outcome and warns against inaction.",
   "यह श्लोक कर्म को फल की आसक्ति से अलग करता है और निष्क्रियता से भी सावधान करता है।",
   "આ શ્લોક કર્મને ફળની આસક્તિથી અલગ કરે છે અને નિષ્ક્રિયતા સામે પણ સાવધ કરે છે."
  ],
  [
   "Choose one useful task you can do today without controlling its result.",
   "आज का एक उपयोगी काम चुनें जिसका परिणाम आपके नियंत्रण में नहीं है।",
   "આજનું એક ઉપયોગી કાર્ય પસંદ કરો જેનું પરિણામ તમારા નિયંત્રણમાં નથી."
  ]
 ],
 [
  "tat",
  "upanishads",
  "तत्त्वमसि",
  "Chandogya Upanishad 6.8.7",
  "https://vedshala.org/chandogya-upanishad/6/8",
  [
   "Tat Tvam Asi",
   "तत्त्वमसि",
   "તત્ત્વમસિ"
  ],
  [
   "Uddalaka teaches Shvetaketu about the subtle essence and self. Vedanta schools differ on how to understand their relationship.",
   "उद्दालक श्वेतकेतु को सूक्ष्म तत्त्व और आत्मा का बोध कराते हैं। वेदान्त परम्पराएँ इनके संबंध की अलग व्याख्या करती हैं।",
   "ઉદ્દાલક શ્વેતકેતુને સૂક્ષ્મ તત્ત્વ અને આત્મા વિશે શીખવે છે. વેદાંત પરંપરાઓ તેમના સંબંધની જુદી વ્યાખ્યા કરે છે."
  ],
  [
   "Consider the difference between an object’s name and what it is made of.",
   "किसी वस्तु के नाम और उसके मूल पदार्थ का अंतर सोचें।",
   "કોઈ વસ્તુના નામ અને તેના મૂળ પદાર્થનો ભેદ વિચારો."
  ]
 ],
 [
  "aham",
  "upanishads",
  "अहं ब्रह्मास्मि",
  "Brihadaranyaka Upanishad 1.4.10",
  "https://vivekavani.com/mahavakyas/",
  [
   "Aham Brahmasmi",
   "अहं ब्रह्मास्मि",
   "અહં બ્રહ્માસ્મિ"
  ],
  [
   "A statement of self and Brahman, especially central to Advaita Vedanta; it is not a claim of personal superiority.",
   "आत्मा और ब्रह्म का यह कथन अद्वैत वेदान्त में विशेष महत्त्व रखता है; यह व्यक्तिगत श्रेष्ठता का दावा नहीं है।",
   "આત્મા અને બ્રહ્મનું આ વાક્ય અદ્વૈત વેદાંતમાં ખાસ મહત્વ ધરાવે છે; તે વ્યક્તિગત શ્રેષ્ઠતાનો દાવો નથી."
  ],
  [
   "Reflect on how your roles change during an ordinary day.",
   "सोचें कि एक सामान्य दिन में आपकी भूमिकाएँ कैसे बदलती हैं।",
   "સામાન્ય દિવસમાં તમારી ભૂમિકાઓ કેવી રીતે બદલાય છે તે વિચારો."
  ]
 ],
 [
  "prajnana",
  "upanishads",
  "प्रज्ञानं ब्रह्म",
  "Aitareya Upanishad 3.1.3",
  "https://vivekavani.com/mahavakyas/",
  [
   "Prajnanam Brahma",
   "प्रज्ञानं ब्रह्म",
   "પ્રજ્ઞાનં બ્રહ્મ"
  ],
  [
   "This passage connects consciousness with Brahman; Advaita reads it as a statement about ultimate reality.",
   "यह अंश चेतना और ब्रह्म को जोड़ता है; अद्वैत इसे परम सत्य का कथन मानता है।",
   "આ અંશ ચેતના અને બ્રહ્મને જોડે છે; અદ્વૈત તેને પરમ સત્યનું વાક્ય માને છે."
  ],
  [
   "Notice a color or sound, and reflect on what it means to be aware of it.",
   "एक रंग या ध्वनि देखें और उसके प्रति जागरूक होने का अर्थ सोचें।",
   "એક રંગ કે ધ્વનિ નોંધો અને તેની જાગૃતિનો અર્થ વિચારો."
  ]
 ],
 [
  "ayam",
  "upanishads",
  "अयमात्मा ब्रह्म",
  "Mandukya Upanishad 2",
  "https://vivekavani.com/mahavakyas/",
  [
   "Ayam Atma Brahma",
   "अयमात्मा ब्रह्म",
   "અયમાત્મા બ્રહ્મ"
  ],
  [
   "The text links the self with Brahman and introduces four quarters of the self, explored in the following verses.",
   "यह पाठ आत्मा को ब्रह्म से जोड़ता है और आत्मा के चार पादों का परिचय देता है, जिनका आगे वर्णन है।",
   "આ પાઠ આત્માને બ્રહ્મ સાથે જોડે છે અને આત્માના ચાર પાદનો પરિચય આપે છે, જે આગળ સમજાવ્યા છે."
  ],
  [
   "Read the reference and note one question about waking and dreaming.",
   "संदर्भ पढ़ें और जागृति व स्वप्न के बारे में एक प्रश्न सोचें।",
   "સંદર્ભ વાંચો અને જાગૃતિ તથા સ્વપ્ન અંગે એક પ્રશ્ન વિચારો."
  ]
 ],
 [
  "dharana",
  "yoga",
  "धारणा",
  "Yoga Sutra 3.1",
  "https://www.himalayanacademy.com/saivite-scriptures/patanjalis-yoga-sutras/",
  [
   "Concentration",
   "धारणा",
   "ધારણા"
  ],
  [
   "Patanjali describes binding attention to a chosen place or point.",
   "पतंजलि ध्यान को चुने हुए स्थान या बिंदु पर स्थिर करने का वर्णन करते हैं।",
   "પતંજલિ ધ્યાનને પસંદ કરેલા સ્થળ કે બિંદુ પર સ્થિર કરવાનું વર્ણવે છે."
  ],
  [
   "Gently return attention to an ordinary sound for a short moment.",
   "कुछ क्षण सहजता से ध्यान एक सामान्य ध्वनि पर लौटाएँ।",
   "થોડી ક્ષણ સહજતાથી ધ્યાન એક સામાન્ય ધ્વનિ પર પાછું લાવો."
  ]
 ],
 [
  "pratyahara",
  "yoga",
  "प्रत्याहार",
  "Yoga Sutra 2.54",
  "https://www.himalayanacademy.com/saivite-scriptures/patanjalis-yoga-sutras/",
  [
   "Sense withdrawal",
   "प्रत्याहार",
   "પ્રત્યાહાર"
  ],
  [
   "The sutra describes the senses disengaging from their objects; a quiet pause is only a modern analogy.",
   "सूत्र इंद्रियों के विषयों से हटने का वर्णन करता है; शांत विराम केवल आधुनिक उपमा है।",
   "સૂત્ર ઇન્દ્રિયોના વિષયોથી દૂર થવાનું વર્ણવે છે; શાંત વિરામ માત્ર આધુનિક ઉપમા છે."
  ],
  [
   "Set aside one optional distraction and notice the ordinary surroundings.",
   "एक वैकल्पिक विकर्षण दूर रखें और आसपास के वातावरण को देखें।",
   "એક વૈકલ્પિક વિક્ષેપ દૂર રાખો અને આસપાસનું વાતાવરણ નોંધો."
  ]
 ],
 [
  "nirodha",
  "yoga",
  "चित्तवृत्तिनिरोध",
  "Yoga Sutra 1.2",
  "https://www.wisdomlib.org/hinduism/book/yoga-sutras-with-bhojas-rajamartanda/d/doc1216997.html",
  [
   "Yoga and mental activity",
   "योग और चित्तवृत्ति",
   "યોગ અને ચિત્તવૃત્તિ"
  ],
  [
   "This foundational definition describes the stilling of mental modifications within classical Yoga.",
   "यह मूल परिभाषा शास्त्रीय योग में चित्तवृत्तियों के निरोध का वर्णन करती है।",
   "આ મૂળ વ્યાખ્યા શાસ્ત્રીય યોગમાં ચિત્તવૃત્તિઓના નિરોધનું વર્ણન કરે છે."
  ],
  [
   "Notice a thought without trying to suppress it or follow it.",
   "एक विचार देखें, उसे दबाने या उसका पीछा करने की कोशिश न करें।",
   "એક વિચાર નોંધો, તેને દબાવવાનો કે અનુસરવાનો પ્રયત્ન ન કરો."
  ]
 ],
 [
  "spanda",
  "shaiva",
  "स्पन्द",
  "Spanda Karika 1",
  "https://indike.org/pramana/in.sampradaya.saiva.trika.darsana.spanda.spandakarika",
  [
   "Spanda and dynamism",
   "स्पन्द और चेतना",
   "સ્પન્દ અને ચેતના"
  ],
  [
   "In Kashmir Shaivism, Spanda concerns the dynamism of consciousness; the opening verse praises Shankara in relation to manifestation and dissolution. Mechanical vibration is not this philosophical principle.",
   "काश्मीर शैव दर्शन में स्पन्द चेतना की गतिशीलता से जुड़ा है; आरम्भिक पद सृष्टि और लय के संदर्भ में शंकर की स्तुति करता है। यांत्रिक कंपन यह दार्शनिक तत्त्व नहीं है।",
   "કાશ્મીર શૈવ દર્શનમાં સ્પન્દ ચેતનાની ગતિશીલતા સાથે જોડાયેલ છે; પ્રથમ શ્લોક સર્જન અને લયના સંદર્ભમાં શંકરની સ્તુતિ કરે છે. યાંત્રિક કંપન આ દાર્શનિક તત્ત્વ નથી."
  ],
  [
   "Notice a changing sound and its disappearance. Treat this as an everyday observation, not proof of a doctrine.",
   "बदलती ध्वनि और उसके समाप्त होने को देखें। इसे सामान्य अवलोकन समझें, किसी सिद्धांत का प्रमाण नहीं।",
   "બદલાતી ધ્વનિ અને તેનું સમાપન નોંધો. તેને સામાન્ય નિરીક્ષણ સમજો, સિદ્ધાંતનો પુરાવો નહીં."
  ]
 ],
 [
  "ahimsa",
  "jain",
  "अहिंसा",
  "Tattvartha Sutra 7.1",
  "https://www.wisdomlib.org/jainism/book/tattvartha-sutra-with-commentary/d/doc1084826.html",
  [
   "Non-harm",
   "अहिंसा",
   "અહિંસા"
  ],
  [
   "Non-injury is among the five Jain vows, alongside truth, non-stealing, chastity and non-possession; commitments differ by way of life.",
   "अहिंसा पाँच जैन व्रतों में है, साथ में सत्य, अचौर्य, ब्रह्मचर्य और अपरिग्रह हैं; जीवनपद्धति के अनुसार पालन भिन्न है।",
   "અહિંસા પાંચ જૈન વ્રતોમાં છે, સાથે સત્ય, અચૌર્ય, બ્રહ્મચર્ય અને અપરિગ્રહ છે; જીવનપદ્ધતિ પ્રમાણે પાલન અલગ છે."
  ],
  [
   "Choose one everyday action that avoids unnecessary harm.",
   "एक दैनिक कार्य चुनें जिससे अनावश्यक हानि टले।",
   "એક દૈનિક કાર્ય પસંદ કરો જેથી બિનજરૂરી હાનિ ટળે."
  ]
 ],
 [
  "ratna",
  "jain",
  "रत्नत्रय",
  "Tattvartha Sutra 1.1",
  "https://www.wisdomlib.org/jainism/book/tattvartha-sutra-with-commentary/d/doc1084584.html",
  [
   "Three jewels",
   "रत्नत्रय",
   "રત્નત્રય"
  ],
  [
   "Right faith, right knowledge and right conduct together constitute the path to liberation in this Jain text.",
   "इस जैन ग्रंथ में सम्यक् दर्शन, ज्ञान और चरित्र मिलकर मोक्षमार्ग बनते हैं।",
   "આ જૈન ગ્રંથમાં સમ્યક્ દર્શન, જ્ઞાન અને ચારિત્ર મળીને મોક્ષમાર્ગ બને છે."
  ],
  [
   "Reflect on how an intention, understanding and action can align.",
   "सोचें कि संकल्प, समझ और आचरण कैसे मेल खा सकते हैं।",
   "સંકલ્પ, સમજ અને આચરણ કેવી રીતે સુસંગત બની શકે તે વિચારો."
  ]
 ],
 [
  "sati",
  "buddhist",
  "सति",
  "Majjhima Nikaya 10",
  "https://suttacentral.net/mn10/en/sujato",
  [
   "Mindful observation",
   "सजग अवलोकन",
   "સજાગ નિરીક્ષણ"
  ],
  [
   "The discourse teaches mindfulness of body, feelings, mind and phenomena within the Buddhist path.",
   "यह बौद्ध प्रवचन शरीर, वेदना, चित्त और धम्म के सजग अवलोकन की शिक्षा देता है।",
   "આ બૌદ્ધ ઉપદેશ શરીર, વેદના, ચિત્ત અને ધમ્મના સજાગ નિરીક્ષણની શિક્ષા આપે છે."
  ],
  [
   "Notice ordinary breathing without forcing its pace. Stop whenever you wish.",
   "बिना गति बदले सामान्य श्वास देखें। जब चाहें रुकें।",
   "ગતિ બદલ્યા વિના સામાન્ય શ્વાસ નોંધો. ઇચ્છો ત્યારે રોકો."
  ]
 ],
 [
  "nonhate",
  "buddhist",
  "अवेर",
  "Dhammapada 5",
  "https://dhammatalks.net/suttacentral/sc2016/sc/en/dhp.html",
  [
   "Letting go of hostility",
   "द्वेष का त्याग",
   "દ્વેષનો ત્યાગ"
  ],
  [
   "The verse teaches that hostility is not ended through hostility, but through its absence.",
   "यह पद सिखाता है कि द्वेष से द्वेष समाप्त नहीं होता, बल्कि अद्वेष से होता है।",
   "આ પદ શીખવે છે કે દ્વેષથી દ્વેષ દૂર થતો નથી, પરંતુ અદ્વેષથી થાય છે."
  ],
  [
   "Think of a minor disagreement and one respectful response, without abandoning your boundaries.",
   "किसी छोटे मतभेद और एक सम्मानजनक उत्तर पर विचार करें, अपनी सीमाएँ बनाए रखते हुए।",
   "નાના મતભેદ અને એક સન્માનજનક પ્રતિભાવ પર વિચાર કરો, પોતાની મર્યાદા જાળવીને."
  ]
 ]
];
export const lessons=rows.map(([id,tradition,term,reference,url,title,summary,activity])=>({id,tradition,term,reference,url,title,summary,activity}));
const ids=new Set(lessons.map(x=>x.id));
export const journeys:Record<string,string[]>={attention:['dharana','pratyahara','nirodha','sati','spanda'],self:['tat','aham','prajnana','ayam'],ethics:['karma','samatva','ahimsa','ratna','nonhate']};
const category:Record<Tradition,CopyKey>={gita:'jnanaGita',upanishads:'jnanaUpanishads',yoga:'jnanaYoga',shaiva:'jnanaShaiva',jain:'jnanaJain',buddhist:'jnanaBuddhist'};
const languages:Language[]=['en','hi','gu'];
export function localText(text:Text,lang:Language){return text[Math.max(0,languages.indexOf(lang))];}
const normalize=(value:string)=>value.normalize('NFKC').toLocaleLowerCase().trim();
export function searchLessons(query:string,tradition='all',journey='all',saved?:ReadonlySet<string>){
 const terms=normalize(query.slice(0,120)).split(/\s+/).filter(Boolean);
 const order=journeys[journey];
 const candidates=order?order.map(id=>lessons.find(x=>x.id===id)!):lessons;
 return candidates.filter(x=>{
  if(tradition!=='all'&&x.tradition!==tradition)return false;
  if(saved&&!saved.has(x.id))return false;
  const hay=normalize([x.id,x.term,x.reference,...x.title,...x.summary,...x.activity,...languages.map(l=>translate(category[x.tradition],l))].join(' '));
  return terms.every(term=>hay.includes(term));
 });
}
export type StudyState={bookmarks:string[];studied:string[]};
export function parseStudy(raw:string):StudyState{
 try{if(raw.length>16000)throw Error();const v=JSON.parse(raw);const safe=(a:unknown)=>Array.isArray(a)?[...new Set(a.filter((x):x is string=>typeof x==='string'&&ids.has(x)))]:[];return {bookmarks:safe(v?.bookmarks),studied:safe(v?.studied)};}catch{return {bookmarks:[],studied:[]};}
}
export function initJnana(start:()=>void){
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const key='spanda-jnana-v1';
 let state:StudyState={bookmarks:[],studied:[]},lang:Language='en',storageError=false;
 try{state=parseStudy(localStorage.getItem(key)??'{}');}catch{storageError=true;}
 const t=(k:CopyKey)=>translate(k,lang);
 function persist(){try{localStorage.setItem(key,JSON.stringify(state));storageError=false;}catch{storageError=true;}}
 function render(next:Language=lang){
  lang=next;const root=el('jnana-lessons');
  const active=document.activeElement instanceof HTMLElement?document.activeElement.dataset.jnanaAction:undefined;
  const query=el<HTMLInputElement>('jnana-search').value,trad=el<HTMLSelectElement>('jnana-tradition').value,journey=el<HTMLSelectElement>('jnana-journey').value;
  const found=searchLessons(query,trad,journey,el<HTMLInputElement>('jnana-bookmarked').checked?new Set(state.bookmarks):undefined);
  const relevant=journeys[journey]??lessons.map(x=>x.id);const completed=relevant.filter(id=>state.studied.includes(id)).length;
  el('jnana-progress').textContent=t('jnanaProgress')+': '+completed+' / '+relevant.length;
  const bar=el<HTMLProgressElement>('jnana-progress-bar');bar.max=relevant.length;bar.value=completed;
  el('jnana-count').textContent=t('jnanaResults')+': '+found.length;
  el('jnana-storage').textContent=storageError?t('jnanaStorage'):'';
  root.replaceChildren();
  if(!found.length){const p=document.createElement('p');p.textContent=t('jnanaEmpty');root.append(p);}
  for(const item of found){
   const card=document.createElement('article');card.className='spanda-reading';card.dataset.lesson=item.id;
   const add=(tag:string,value:string)=>{const n=document.createElement(tag);n.textContent=value;card.append(n);return n;};
   add('small',t(category[item.tradition]));add('h3',localText(item.title,lang)+' · '+item.term);add('p',localText(item.summary,lang));
   const a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=item.reference;card.append(a);
   add('h4',t('jnanaActivity'));add('p',localText(item.activity,lang));
   const btn=(action:string,label:string,handler:()=>void,pressed?:boolean)=>{const b=document.createElement('button');b.type='button';b.className='spanda-stop';b.dataset.jnanaAction=item.id+'-'+action;b.textContent=label;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=handler;card.append(b);};
   const saved=state.bookmarks.includes(item.id),studied=state.studied.includes(item.id);
   btn('bookmark',t(saved?'jnanaRemove':'jnanaBookmark'),()=>{state.bookmarks=saved?state.bookmarks.filter(x=>x!==item.id):[...state.bookmarks,item.id];persist();render();},saved);
   btn('study',t(studied?'jnanaUnread':'jnanaRead'),()=>{state.studied=studied?state.studied.filter(x=>x!==item.id):[...state.studied,item.id];persist();render();},studied);
   btn('practice',t('jnanaPractice'),start);
   root.append(card);
  }
  if(active){const b=[...root.querySelectorAll<HTMLButtonElement>('button')].find(n=>n.dataset.jnanaAction===active);if(b)b.focus();else el<HTMLInputElement>('jnana-search').focus();}
 }
 el<HTMLInputElement>('jnana-search').oninput=()=>render();
 for(const id of ['jnana-tradition','jnana-journey','jnana-bookmarked'])el<HTMLInputElement>(id).onchange=()=>render();
 el<HTMLButtonElement>('jnana-reset').onclick=()=>{if(!window.confirm(t('jnanaConfirm')))return;state={bookmarks:[],studied:[]};try{localStorage.removeItem(key);storageError=false;}catch{storageError=true;}render();};
 return render;
}
