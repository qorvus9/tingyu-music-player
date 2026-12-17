window.musicServer.get().then(value => { document.querySelector('#server').value = value; });
document.querySelector('#settings').addEventListener('submit', async event => {
  event.preventDefault();
  try { await window.musicServer.save(document.querySelector('#server').value); }
  catch (error) { document.querySelector('#error').textContent = error.message.replace(/^Error invoking remote method '[^']+': Error: /, ''); }
});
