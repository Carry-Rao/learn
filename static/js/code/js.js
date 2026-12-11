export default [
  { reg: /\/\/[^\n]*|\/\*[\s\S]*?\*\//g, type: "comment" },
  { reg: /(["'`])(?:(?!\1)[^\\]|\\.)*?\1/g, type: "string" },
  {
    reg: /\b(let|const|var|function|if|else|return|for|while|do|switch|case|default|break|continue|class|extends|super|import|export|from|as|new|delete|typeof|instanceof|in|of|try|catch|finally|throw|async|await|yield|this|static|get|set|void|undefined|null|true|false)\b/g,
    type: "keyword"
  },
  {
    reg: /\b(console|window|document|globalThis|Math|JSON|Object|Array|String|Number|Boolean|Promise|Map|Set|WeakMap|WeakSet|Date|Error|RegExp|Symbol|BigInt|fetch|setTimeout|clearTimeout|setInterval|clearInterval|requestAnimationFrame|localStorage|sessionStorage|navigator|location|history)\b/g,
    type: "builtin"
  },
  { reg: /\b(0[xX][\da-fA-F]+|\d+(?:\.\d+)?)\b/g, type: "number" }
];