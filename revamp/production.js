// Production-only integration of the approved design. No invitation URLs here.
const releasePaths={home:'/',mastermind:'/mastermind/',community:'/community/','done-for-you':'/done-for-you',contact:'/contact/',terms:'/terms/','checkout-mastermind':'/checkout/mastermind/','checkout-community':'/checkout/community/','checkout-mentorship':'/checkout/mentorship/','checkout-store':'/checkout/store/','checkout-complete':'/checkout/complete/','checkout-ads':'/checkout/ads/'};
function releaseRoute(){
  if(location.pathname==='/esa/community-landing.htm')return 'community';
  const hash=location.hash.slice(1);
  if(hash && hash!=='content')return hash;
  return Object.entries(releasePaths).find(([,path])=>path===location.pathname)?.[0]||'home';
}
function purchaseDisclosure(){return '<label class="purchase-consent"><input type="checkbox" id="purchase-consent" required><span id="purchase-acceptance-note">I have read and accept the <a href="/terms/" target="_blank" rel="noopener">Terms &amp; Conditions</a>.</span></label>';}
function contact(){return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><p class="eyebrow">Ask before you buy</p><h1>What is stopping you from starting?</h1><p>Not sure whether to learn it yourself or get a store built? Tell us what you have tried, where you are stuck and what help you need. Ask before choosing a package.</p><a class="cta full" href="https://wa.me/27812705358?text=Hi%20Ecom%20SA.%20Can%20you%20help%20me%20choose%20the%20right%20option%3F" target="_blank" rel="noopener noreferrer">Ask the team on WhatsApp ↗</a></div></div></section>`;}
function terms(){return `<section class="audit"><div class="wrap center">
  <p class="eyebrow">Purchase terms · 10 September 2026</p><h1>Know what you’re buying.</h1>
  <h2>Mastermind — R399 once off</h2>
  <p>A two-hour live class on the Wednesday shown at checkout, 19:00–21:00 SAST. Includes live questions, the Brand Startup Checklist and WhatsApp community access. No replay.</p>
  <p>Bookings close Tuesday at 22:00 SAST, then move to the following Wednesday. Contact us before buying if you cannot attend. A payment received after the cutoff needs a session review by the team.</p>
  <h2>Community access — R849 once off</h2>
  <p>One payment for the listed store-building lessons, guided build plan, AI prompts, Meta Ads training and community access.</p>
  <p>After verified payment, we activate dashboard membership for your checkout email and send a welcome email. Sign in with that same email address to receive your login code.</p>
  <p>Use the confirmation page to join WhatsApp and Discord. Save the groups in your apps. If you lose the confirmation page or need help joining, contact the team with your payment reference.</p>
  <p>The Mastermind, store builds and personal mentorship are separate purchases. Existing members’ billing arrangements are unchanged.</p>
  <h2>Optional mentorship</h2>
  <p>Personal mentorship is a separate opt-in offer. It is never added to a community purchase.</p>
  <p>Automatic billing will be handled through Skool; the mentorship subscription is not open for purchase on this website yet. Confirm its final currency, price, scope, renewal and cancellation terms before subscribing.</p>
  <h2>Store builds and creative services</h2>
  <p>Done4U E-Commerce fulfils these services with payment through the Ecom SA members checkout: store R3,500; store plus launch creative R6,000; launch ads R1,000.</p>
  <p>The five-day target begins after payment and a complete brief. Shopify, domains, paid apps, products, fulfilment and advertising spend are extra. Community access is not included.</p>
  <h2>Refunds and acceptance</h2>
  <p>The optional express upgrade costs R1,000 extra on the Store Build or Complete package. The Shopify store is delivered within six hours after payment is verified and working Shopify collaborator access and a complete brand/product brief have been received. Arrange access immediately after payment; do not send passwords or login codes. The six-hour deadline covers the Shopify store only, not launch creative, advertising or other services.</p>
  <p><strong>No refunds, except where required by law.</strong> There is no money-back or earnings guarantee. This policy does not limit your statutory consumer rights or remedies for non-performance, defective services or misrepresentation.</p>
  <p>Read these terms before paying. You must accept these terms before continuing; completing payment confirms your purchase on those terms.</p>
  <h2>Results and running costs</h2>
  <p>Sales screenshots are individual examples, not profit, typical outcomes or guaranteed earnings. You are responsible for your business decisions and costs. The work plan is not a guaranteed first-sale deadline.</p>
  <h2>Privacy and payments</h2>
  <p>We record your name, checkout email, optional WhatsApp number, purchase and payment references to confirm payment, activate dashboard access and help with purchase support.</p>
  <p>We send transactional access emails; providing a WhatsApp number does not opt you into marketing.</p>
  <p>Card details are entered on Stitch, not on this website. A secure browser cookie protects your payment confirmation; another device may need assistance from the team.</p>
  <p>This site uses Meta Pixel for advertising measurement.</p>
  <p>Joining WhatsApp or Discord is your choice and is subject to that platform’s privacy settings and terms; other group members may see your profile and, on WhatsApp, your phone number.</p>
  <p>Contact us for purchase, access or personal-information requests.</p>
  <a class="cta full" href="/contact/">Contact Ecom SA ↗</a></div></section>`;}
checkout=function(key){
  if(['community','store','complete','ads'].includes(key))return memberCheckout(key);
  if(key==='mastermind')return yocoCheckout(key);
  if(key==='mentorship')return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><h1>Need help with your specific situation?</h1><p>Mentorship is a separate, optional subscription. We’re finalising the Skool plan; it is not added to your R849 payment.</p><a class="cta full" href="/contact/">Ask about mentorship ↗</a></div></div></section>`;
  return home();
};
function releaseHtml(html){return html.replace(/href="#([a-z-]+)"/g,(match,key)=>releasePaths[key]?`href="${releasePaths[key]}"`:match).replaceAll('assets/','/esa/assets/').replaceAll('media/','/esa/media/');}
const originalRender=render;
render=function(){
  originalRender();
  document.querySelectorAll('a[href^="#"]').forEach(a=>{const target=releasePaths[a.getAttribute('href').slice(1)];if(target)a.href=target;});
  const route=releaseRoute();
  document.querySelectorAll('nav a').forEach(a=>{if(a.pathname===releasePaths[route])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
};
