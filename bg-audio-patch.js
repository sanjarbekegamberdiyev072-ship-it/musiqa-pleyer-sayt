/* Music Playlist UZB: telefonda ekran o'chganda ham MP3 chalishi uchun */
(function () {
  const touch = window.matchMedia('(pointer: coarse)').matches;

  // Ekvalayzer va jonli spektr Web Audio orqali ishlaydi. Ba'zi telefonlarda ekran o'chganda
  // shu tizim ovozni to'xtatib qo'yadi. Shuning uchun telefonda uni ishga tushirmaymiz:
  // musiqa to'g'ridan-to'g'ri audio elementdan chaladi (ishonchliroq).
  if (touch) {
    window.initAudioGraph = function () { audioGraphCorsBlocked = true; };
  }

  aud.preload = 'auto';
  aud.setAttribute('playsinline', '');
  aud.setAttribute('x-webkit-airplay', 'allow');
})();
