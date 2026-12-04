document.documentElement.dataset.theme='dark';
document.getElementById('nexFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{document.getElementById('nexAccessStatus').textContent='Pantalla completa no disponible';}};
