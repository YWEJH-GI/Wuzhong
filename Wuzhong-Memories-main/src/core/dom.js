const $ = (id) => document.getElementById(id),
  cv = $("v"),
  gl = cv.getContext("webgl2", { antialias: true, alpha: false });

const book = $("book"),
  bubble = $("speaker"),
  sceneTalk = $("talkbox");

export { $, cv, book, bubble, sceneTalk, gl };
