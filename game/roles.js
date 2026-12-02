'use strict';
// 角色定義集中在這裡。新增角色：加一筆 ROLES；若有夜晚行動，再加進 NIGHT_ORDER、CALLS，並在 engine.js 的 nightAct 處理。
const ROLES = {
  werewolf: { name: '狼人', team: 'wolf', camp: 'wolf', desc: '每晚和隊友一起選擇一名擊殺對象；可以看到隊友是誰' },
  seer: { name: '預言家', team: 'good', camp: 'god', desc: '每晚查驗一人，結果只有「好人」或「狼人」；不能驗自己' },
  witch: { name: '女巫', team: 'good', camp: 'god', desc: '解藥、毒藥各一瓶。可以看到當晚被刀的人；不能毒自己' },
  hunter: { name: '獵人', team: 'good', camp: 'god', desc: '死亡時可以開槍帶走一人' },
  guard: { name: '守衛', team: 'good', camp: 'god', desc: '每晚守護一人，被守護的人不會被狼刀殺死；可以空守' },
  villager: { name: '平民', team: 'good', camp: 'villager', desc: '沒有能力' },
};
const NIGHT_ORDER = ['guard', 'werewolf', 'witch', 'seer'];
const CALLS = { // [睜眼台詞, 閉眼台詞]
  guard: ['守衛請睜眼，請選擇今晚要守護的玩家', '守衛請閉眼'],
  werewolf: ['狼人請睜眼，請確認隊友，並選擇今晚要擊殺的玩家', '狼人請閉眼'],
  witch: ['女巫請睜眼，請決定是否使用解藥或毒藥', '女巫請閉眼'],
  seer: ['預言家請睜眼，請選擇要查驗的玩家', '預言家請閉眼'],
};
module.exports = { ROLES, NIGHT_ORDER, CALLS };
