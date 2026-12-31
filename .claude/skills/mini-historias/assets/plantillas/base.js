const h = historia({ titulo: '{{TITULO}}', paleta: 'verano', semilla: 7, portada: { escena: 'final', en: 1.15, titulo: 'No me *derrito*' } });

const ana = h.personaje('Frutilla', { cuerpo: 'cucurucho', color: '#ef7f95', textura: 'frutas', brazos: true, voz: 'aguda' });

h.escena('gancho', { musica: 'picara' }, (e) => {
  e.decorado('fachada', { momento: 'tarde' }); // el cartel toma el nombre del kit de marca; sin kit, pasale rotulo: 'El nombre'
  const a = e.pone(ana, { x: 504, y: 1740, escala: 1.6, siente: 'nervioso', entra: 'cae' });
  e.luego(0.5);
  a.dice('Hoy *no* me derrito.', { siente: 'enojado' });
});

h.escena('final', { entra: 'derrite' }, (e) => {
  e.decorado('rayos');
  const a = e.pone(ana, { x: 504, y: 1720, escala: 2.1, siente: 'resignado' });
  a.derrite(0.9, { dura: 1.4 });
  e.cartel('32 grados.', { estilo: 'remate' });
});
