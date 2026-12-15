// Abre los links cortos de "Compartir" de Google Maps (https://maps.app.goo.gl/...) y devuelve el link largo,
// que trae las coordenadas y el nombre del lugar. El navegador no puede hacerlo solo (Google no lo permite desde otra página).
// Solo acepta links de Google Maps: no sirve para abrir otras páginas. No guarda nada.
const CORTO = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\/[\w\-?=&%.\/]+$/i;
const DE_GOOGLE = h=> /(^|\.)goo\.gl$/i.test(h) || /(^|\.)google\.[a-z.]+$/i.test(h);
const MAPA = u=> /^https:\/\/(www\.|maps\.)?google\.[a-z.]+\/maps/i.test(u);
const responder = (datos, estado = 200)=> new Response(JSON.stringify(datos), {status: estado,
  headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}});

export async function onRequestGet({request}){
  const pedido = new URL(request.url).searchParams.get('u') || '';
  if(pedido.length > 300 || !CORTO.test(pedido)) return responder({error: 'link'}, 400);
  let actual = pedido;
  for(let i = 0; i < 5; i++){
    let r;
    try{ r = await fetch(actual, {redirect: 'manual', headers: {'user-agent': 'reparto-cedulas/1.0 (+https://mapa-berisso.pages.dev)'}}); }
    catch(e){ return responder({error: 'google'}, 502); }
    const sig = r.headers.get('location'); if(!sig) break;
    const u = new URL(sig, actual);
    if(!DE_GOOGLE(u.hostname)) break;
    if(/^consent\./i.test(u.hostname) && u.searchParams.get('continue')) actual = u.searchParams.get('continue');   // aviso de cookies
    else actual = u.toString();
    if(MAPA(actual)) return responder({url: actual});
  }
  return responder({error: 'sin lugar'}, 404);
}
