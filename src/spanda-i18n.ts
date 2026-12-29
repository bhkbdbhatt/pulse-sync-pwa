// Original interface copy and paraphrases; private legacy workspace remains English.
export const languages = ['en','hi','gu'] as const;
export type Language = typeof languages[number];
const copy = {
language:['Language','भाषा','ભાષા'],
eyebrow:['INDIAN WISDOM · SENSORY AWARENESS','भारतीय दर्शन · संवेदना की जागरूकता','ભારતીય દર્શન · સંવેદનાની જાગૃતિ'],
headline:['From sensation to awareness.','संवेदना से जागरूकता तक।','સંવેદનાથી જાગૃતિ સુધી.'],
intro:['Explore touch, sound, natural breath, reflection and silence. An optional practice, not a medical treatment or a promise of spiritual attainment.','स्पर्श, ध्वनि, सहज श्वास, चिंतन और मौन का अनुभव करें। यह वैकल्पिक अभ्यास है, चिकित्सा या आध्यात्मिक सिद्धि का वादा नहीं।','સ્પર્શ, ધ્વનિ, સહજ શ્વાસ, ચિંતન અને મૌનનો અનુભવ કરો. આ વૈકલ્પિક અભ્યાસ છે, સારવાર કે આધ્યાત્મિક સિદ્ધિનું વચન નથી.'],
touch:['Touch','स्पर्श','સ્પર્શ'],sound:['Sound','नाद','નાદ'],breath:['Breath','श्वास','શ્વાસ'],wisdom:['Wisdom','ज्ञान','જ્ઞાન'],awareness:['Awareness','साक्षी भाव','સાક્ષીભાવ'],silence:['Silence','मौन','મૌન'],
touchTitle:['Sparsha · Touch awareness','स्पर्श · संवेदना की जागरूकता','સ્પર્શ · સંવેદનાની જાગૃતિ'],
touchText:['Try one short tactile cue. Notice the sensation and the pause. Phone vibration depends on your browser and device.','एक छोटा स्पर्श संकेत आज़माएँ। संवेदना और विराम को देखें। फोन का कंपन ब्राउज़र और उपकरण पर निर्भर है।','એક ટૂંકો સ્પર્શ સંકેત અજમાવો. સંવેદના અને વિરામને અનુભવો. ફોનનું કંપન બ્રાઉઝર અને ઉપકરણ પર આધારિત છે.'],
pattern:['Pattern','लय','લય'],single:['Single cue','एक संकेत','એક સંકેત'],double:['Double cue','दो संकेत','બે સંકેત'],interval:['Interval cue','अंतराल संकेत','અંતરાલ સંકેત'],
visual:['Visual only (no vibration)','केवल दृश्य (कंपन नहीं)','માત્ર દૃશ્ય (કંપન નહીં)'],
start:['Start','शुरू करें','શરૂ કરો'],stop:['Stop practice','अभ्यास रोकें','અભ્યાસ રોકો'],
soundTitle:['Nada · Listening awareness','नाद · सुनने की जागरूकता','નાદ · શ્રવણની જાગૃતિ'],
soundText:['Listen to an original synthesized sound at low device volume. Notice when your attention wanders. No recording or microphone access.','कम आवाज़ में कृत्रिम रूप से निर्मित ध्वनि सुनें। ध्यान भटके तो उसे देखें। रिकॉर्डिंग या माइक्रोफ़ोन की आवश्यकता नहीं।','ઓછા અવાજે કૃત્રિમ રીતે રચાયેલ ધ્વનિ સાંભળો. ધ્યાન ભટકે ત્યારે તેને નોંધો. રેકોર્ડિંગ કે માઇક્રોફોનની જરૂર નથી.'],
nadaIndian:['Indian-inspired sounds','भारतीय संगीत से प्रेरित ध्वनियाँ','ભારતીય સંગીતથી પ્રેરિત ધ્વનિઓ'],
nadaOriginal:['Original soundscapes','मूल परिवेश ध्वनियाँ','મૂળ પરિસરની ધ્વનિઓ'],
nadaDisclaimer:['Original procedural approximations, not recordings or classical performances.','ये मूल डिजिटल ध्वनि रचनाएँ हैं, वास्तविक रिकॉर्डिंग या शास्त्रीय प्रस्तुति नहीं।','આ મૂળ ડિજિટલ ધ્વનિ રચનાઓ છે, વાસ્તવિક રેકોર્ડિંગ કે શાસ્ત્રીય રજૂઆત નથી.'],
nadaAccompaniment:['Add soft tanpura accompaniment','मृदु तानपुरा संगत जोड़ें','મૃદુ તાનપુરાની સંગત ઉમેરો'],
nadaListen:['Start listening','सुनना शुरू करें','સાંભળવાનું શરૂ કરો'],
nadaLegacy:['An original synthesized ambient sound. Listen gently at a comfortable volume.','मूल डिजिटल परिवेश ध्वनि। आरामदायक आवाज़ में धीरे से सुनें।','મૂળ ડિજિટલ પરિસરની ધ્વનિ. અનુકૂળ અવાજે શાંતિથી સાંભળો.'],
layer:['Sound','ध्वनि','ધ્વનિ'],volume:['Volume','आवाज़','અવાજ'],listen:['Listen for 30 seconds','30 सेकंड सुनें','30 સેકન્ડ સાંભળો'],
layer_rain:['Gentle rain','हल्की बारिश','હળવો વરસાદ'],layer_tone:['Soft tone','मृदु स्वर','મૃદુ સ્વર'],layer_ocean:['Ocean waves','समुद्री लहरें','સમુદ્રનાં મોજાં'],layer_wind:['Forest wind','वन की हवा','વનનો પવન'],layer_fire:['Crackling fire','अग्नि की ध्वनि','અગ્નિનો અવાજ'],layer_stream:['Flowing stream','बहता जल','વહેતું પાણી'],layer_white:['White noise','व्हाइट नॉइज़','વ્હાઇટ નોઇઝ'],layer_pink:['Pink noise','पिंक नॉइज़','પિંક નોઇઝ'],layer_brown:['Brown noise','ब्राउन नॉइज़','બ્રાઉન નોઇઝ'],layer_bells:['Soft chimes','मृदु घंटियाँ','મૃદુ ઘંટડીઓ'],layer_drone:['Ambient drone','स्थिर परिवेश स्वर','સ્થિર પરિબળ સ્વર'],layer_birds:['Birdlike chirps','पक्षी जैसी ध्वनि','પક્ષી જેવો કલરવ'],
breathTitle:['Shvasa · Natural breath','श्वास · सहज श्वास','શ્વાસ · સહજ શ્વાસ'],
breathText:['Notice your natural breathing. No breath holding or forced pace. Stop if uncomfortable.','अपनी सहज श्वास को देखें। श्वास रोकना या गति बदलना आवश्यक नहीं। असुविधा हो तो रुकें।','તમારા સહજ શ્વાસને અનુભવો. શ્વાસ રોકવાની કે ગતિ બદલવાની જરૂર નથી. અસ્વસ્થતા થાય તો રોકો.'],
minute:['Start a one-minute practice','एक मिनट का अभ्यास शुरू करें','એક મિનિટનો અભ્યાસ શરૂ કરો'],
wisdomTitle:['Jnana · Philosophy and reflection','ज्ञान · दर्शन और चिंतन','જ્ઞાન · દર્શન અને ચિંતન'],
wisdomText:['Explore a few source-referenced ideas. These short explanations are original summaries, not literal translations or authoritative commentary.','स्रोत-संदर्भ सहित कुछ विचार पढ़ें। ये संक्षिप्त सार हैं, शाब्दिक अनुवाद या प्रामाणिक भाष्य नहीं।','સ્રોત સંદર્ભ સાથે થોડા વિચારો વાંચો. આ ટૂંકા સાર છે, શાબ્દિક અનુવાદ કે અધિકૃત ભાષ્ય નથી.'],
samatva:['The Bhagavad Gita 2.48 describes steadiness amid success and failure. Reflect on how you respond to both.','भगवद्गीता 2.48 सफलता और असफलता में समभाव का वर्णन करती है। दोनों पर अपनी प्रतिक्रिया पर विचार करें।','ભગવદ્ ગીતા 2.48 સફળતા અને નિષ્ફળતામાં સમભાવનું વર્ણન કરે છે. બંને પ્રત્યેની તમારી પ્રતિક્રિયા પર વિચાર કરો.'],
dharana:['Yoga Sutra 3.1 describes concentration on a chosen point. Try returning attention gently to one sound.','योगसूत्र 3.1 किसी चुने हुए बिंदु पर ध्यान केंद्रित करने का वर्णन करता है। धीरे से एक ध्वनि पर ध्यान लौटाएँ।','યોગસૂત્ર 3.1 પસંદ કરેલા બિંદુ પર એકાગ્રતાનું વર્ણન કરે છે. ધીમેથી એક ધ્વનિ પર ધ્યાન પાછું લાવો.'],
pratyahara:['Yoga Sutra 2.54 describes drawing the senses away from their objects. A quiet pause is a modern exercise inspired by this idea, not the full classical practice.','योगसूत्र 2.54 इंद्रियों को उनके विषयों से हटाने का वर्णन करता है। मौन विराम इससे प्रेरित आधुनिक अभ्यास है, पूर्ण पारंपरिक साधना नहीं।','યોગસૂત્ર 2.54 ઇન્દ્રિયોને તેમના વિષયોથી દૂર કરવાનું વર્ણન કરે છે. શાંત વિરામ એ પ્રેરિત આધુનિક અભ્યાસ છે, સંપૂર્ણ પરંપરાગત સાધના નથી.'],
spandaNote:['Spanda is a philosophical term in Kashmir Shaivism. A phone’s mechanical vibration is not equivalent to consciousness or spiritual realization.','स्पन्द कश्मीर शैव दर्शन का शब्द है। फोन का यांत्रिक कंपन चेतना या आध्यात्मिक अनुभूति के समान नहीं है।','સ્પન્દ કાશ્મીર શૈવ દર્શનનો શબ્દ છે. ફોનનું યાંત્રિક કંપન ચેતના કે આધ્યાત્મિક અનુભૂતિ સમાન નથી.'],
awarenessTitle:['Sakshi · Observing experience','साक्षी · अनुभव का अवलोकन','સાક્ષી · અનુભવનું નિરીક્ષણ'],
awarenessText:['Notice a sensation, thought or sound without needing to change it. Return to your surroundings whenever you choose.','संवेदना, विचार या ध्वनि को बदलने की आवश्यकता के बिना देखें। जब चाहें आसपास के वातावरण पर ध्यान लौटाएँ।','સંવેદના, વિચાર કે ધ્વનિને બદલ્યા વિના નોંધો. જ્યારે ઇચ્છો ત્યારે આસપાસના વાતાવરણ પર ધ્યાન પાછું લાવો.'],
reflection:['Optional reflection (not saved)','वैकल्पिक चिंतन (सहेजा नहीं जाता)','વૈકલ્પિક ચિંતન (સંગ્રહ થતો નથી)'],clear:['Clear reflection','चिंतन मिटाएँ','ચિંતન દૂર કરો'],
silenceTitle:['Mauna · Quiet pause','मौन · शांत विराम','મૌન · શાંત વિરામ'],
silenceText:['A silent timer with no sound or vibration. Keep your eyes open or closed as comfortable.','ध्वनि और कंपन के बिना मौन टाइमर। सुविधानुसार आँखें खुली या बंद रखें।','ધ્વનિ અને કંપન વિના મૌન ટાઇમર. અનુકૂળ હોય તેમ આંખો ખુલ્લી કે બંધ રાખો.'],
duration:['Duration','अवधि','સમયગાળો'],ready:['Ready','तैयार','તૈયાર'],running:['Practice running','अभ्यास जारी है','અભ્યાસ ચાલુ છે'],completed:['Practice complete','अभ्यास पूरा हुआ','અભ્યાસ પૂર્ણ થયો'],stopped:['Practice stopped','अभ्यास रुक गया','અભ્યાસ રોકાયો'],
motor:['Vibration requested; motor movement is not measured.','कंपन का अनुरोध भेजा; वास्तविक कंपन मापा नहीं गया।','કંપનની વિનંતી મોકલાઈ; વાસ્તવિક કંપન માપવામાં આવતું નથી.'],
preview:['Visual cue only','केवल दृश्य संकेत','માત્ર દૃશ્ય સંકેત'],audioUnavailable:['Audio unavailable in this browser','इस ब्राउज़र में ध्वनि उपलब्ध नहीं','આ બ્રાઉઝરમાં ધ્વનિ ઉપલબ્ધ નથી'],
privateTitle:['Private connection · separate workspace','निजी संपर्क · अलग कार्यक्षेत्र','ખાનગી જોડાણ · અલગ કાર્યક્ષેત્ર'],
privateText:['Optional adult-only tools for consensual private connection and external devices. No connection opens until you explicitly enter. The existing advanced workspace uses English controls in V4.','सहमति वाले निजी संपर्क और बाहरी उपकरणों के लिए वैकल्पिक वयस्क कार्यक्षेत्र। प्रवेश करने से पहले कोई कनेक्शन नहीं खुलता। V4 में उन्नत कार्यक्षेत्र अंग्रेज़ी में है।','સંમતિ આધારિત ખાનગી જોડાણ અને બાહ્ય ઉપકરણો માટે વૈકલ્પિક પુખ્ત કાર્યક્ષેત્ર. સ્પષ્ટ પ્રવેશ પહેલાં કોઈ જોડાણ ખુલતું નથી. V4માં અદ્યતન કાર્યક્ષેત્ર અંગ્રેજીમાં છે.'],
consent:['I am 18 or older and choose to enter. Device and partner control require separate opt-in.','मैं 18 वर्ष या उससे अधिक आयु का हूँ और प्रवेश चुनता हूँ। उपकरण और साथी नियंत्रण की अलग अनुमति आवश्यक है।','હું 18 વર્ષ કે તેથી વધુ ઉંમરનો છું અને પ્રવેશ પસંદ કરું છું. ઉપકરણ અને સાથી નિયંત્રણ માટે અલગ સંમતિ જરૂરી છે.'],
enter:['Enter private workspace','निजी कार्यक्षेत्र में प्रवेश करें','ખાનગી કાર્યક્ષેત્રમાં પ્રવેશો'],
privacy:['Wellness is local. No account, analytics, microphone, biometric or remote control is required. Language preference is stored locally.','वेलनेस स्थानीय है। खाता, विश्लेषिकी, माइक्रोफ़ोन, बायोमेट्रिक या दूरस्थ नियंत्रण आवश्यक नहीं। भाषा की पसंद स्थानीय रूप से सहेजी जाती है।','વેલનેસ સ્થાનિક છે. એકાઉન્ટ, વિશ્લેષણ, માઇક્રોફોન, બાયોમેટ્રિક કે દૂરસ્થ નિયંત્રણની જરૂર નથી. ભાષાની પસંદગી સ્થાનિક રીતે સંગ્રહાય છે.']
} as const;
export type CopyKey = keyof typeof copy;
export function resolveLanguage(value:string|null):Language{return languages.find(l=>l===value)??'en';}
export function translate(key:CopyKey,lang:Language):string{return copy[key][languages.indexOf(lang)];}
export const copyKeys=Object.keys(copy) as CopyKey[];
