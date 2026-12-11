export default [
  { reg: /#[^\n]*/g, type: "comment" },
  { reg: /(["'])(?:(?!\1)[^\\]|\\.)*?\1/g, type: "string" },
  {
    reg: /\b(echo|printf|cd|pwd|ls|cat|grep|awk|sed|cut|sort|uniq|head|tail|wc|find|xargs|if|then|else|elif|fi|for|in|do|done|while|until|case|esac|function|return|exit|export|local|read|source|test|sudo|apt|dnf|pacman|make|gcc|g\+\+|insmod|rmmod|modprobe|dmesg|mount|umount|chmod|chown|ln|cp|mv|rm|mkdir|tar|curl|wget|git|systemctl|journalctl)\b/g,
    type: "keyword"
  },
  { reg: /\$\{[^}]+\}|\$\w+/g, type: "attr" },
  { reg: /--?[a-zA-Z][\w-]*/g, type: "builtin" },
  { reg: /\b\d+\b/g, type: "number" }
];