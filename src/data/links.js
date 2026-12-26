// ── 数据说明 ─────────────────────────────────────────────────────────────────
// tab ID:  official | general | combat | crafting | life
// 链接对象字段:
//   name   — 显示名称（必填）
//   url    — 目标地址（必填）
//   style  — 芯片颜色 key，对应 CSS chip-* 类：
//            basic/blue/green/red/pink/orange/teal/violet/yellow/brown/wheat/grey/olive/navy/purple
//   icon       — 图标 key（可选）：
//                品牌 SVG：qq / youtube / twitter / reddit
//                Emoji：见 LinkChip.jsx 的 EMOJI 映射表
//                省略则渲染纯文字芯片
//   thirdParty — 是否属于第三方插件/科技/Mod 相关链接（可选，默认 false；开启开关后才显示）
// ─────────────────────────────────────────────────────────────────────────────

export const tabs = [
  { id: 'all',      label: '全部',     emoji: '◈' },
  { id: 'official', label: '官方资源', emoji: '🏛' },
  { id: 'general',  label: '综合交流', emoji: '📚' },
  { id: 'combat',   label: '副本战斗', emoji: '⚔' },
  { id: 'crafting', label: '生产采集', emoji: '🔨' },
  { id: 'life',     label: '娱乐生活', emoji: '🎪' },
]

export const categories = [
  {
    id: 'cn-official',
    tab: 'official',
    name: '国服官方',
    links: [
      { name: '国服官网',       icon: 'globe',         style: 'blue',  url: 'https://ff.web.sdo.com/web8/index.html#/index' },
      { name: '道具商城',       icon: 'shopping cart', style: 'basic', url: 'https://qu.sdo.com/game/1' },
      { name: '周边商城',                               style: 'basic', url: 'https://qu.sdo.com/surround-shop?merchantId=1' },
      { name: '后勤补给站',                             style: 'basic', url: 'https://actff1.web.sdo.com/project/141028dgf/index.html' },
      { name: '陆行鸟礼物站',                           style: 'basic', url: 'https://ffpay.sdo.com/pc/giftsStation/index.html#/index' },
      { name: '官方微博',       icon: 'weibo',         style: 'basic', url: 'https://weibo.com/cnff14' },
      { name: '官方B站',                                style: 'pink',  url: 'https://space.bilibili.com/6655514' },
      { name: '丝瓜卡夫卡',    icon: 'weibo',         style: 'basic', url: 'https://weibo.com/siguakafuka' },
      { name: '违规处理平台',   icon: 'exclamation',   style: 'red',   url: 'https://actff1.web.sdo.com/project/20210621ffviolation/index.html#/index' },
      { name: '萌新招待',       icon: 'seedling',      style: 'green', url: 'https://actff1.web.sdo.com/20190315Zhaodai/index.html#/index' },
      { name: '石之家',                                 style: 'basic', url: 'https://ff14risingstones.web.sdo.com/pc/index.html#/post' },
      { name: '游戏充值(盛趣)', icon: 'donate',        style: 'green', url: 'https://pay.sdo.com/item/GWPAY-100001900' },
      { name: '游戏充值(腾讯)', icon: 'donate',        style: 'blue',  url: 'https://www.wegame.com.cn/mall/list.html?game_id=2000340' },
      { name: '积分中心',                              style: 'basic', url: 'https://qu.sdo.com/personal-center?merchantId=#pointsindex-1' },
      { name: '💎 水晶冲突',                          style: 'basic', url: 'https://actff1.web.sdo.com/project/ffcrystranking/index.html#/index' },
    ],
  },
  {
    id: 'int-official',
    tab: 'official',
    name: '国际服官方',
    links: [
      { name: '国际服官网', icon: 'globe',    style: 'blue',  url: 'https://www.finalfantasyxiv.com/' },
      { name: 'LodeStone',  icon: 'database', style: 'red',   url: 'https://jp.finalfantasyxiv.com/lodestone/playguide/db/' },
      { name: '官方油管',   icon: 'youtube',  style: 'red',   url: 'https://www.youtube.com/user/FINALFANTASYXIV' },
      { name: '官方推特',   icon: 'twitter',  style: 'blue',  url: 'https://twitter.com/ff_xiv_jp' },
      { name: '道具商城',   icon: 'cart',     style: 'basic', url: 'https://store.finalfantasyxiv.com/ffxivstore/ja-jp/' },
      { name: '莫古站',                        style: 'basic', url: 'https://secure.square-enix.com/account/app/svc/ffxivshopacctop' },
      { name: '官方论坛',                       style: 'basic', url: 'https://forum.square-enix.com/ffxiv/forum.php' },
      { name: '官方博客',   icon: 'document', style: 'basic', url: 'https://jp.finalfantasyxiv.com/blog/' },
    ],
  },
  {
    id: 'general-db',
    tab: 'general',
    name: '综合型网站&数据库',
    links: [
      { name: '素素攻略站',             style: 'basic',   url: 'https://www.ffxiv.cn/v2/' },
      { name: '新人攻略站-新大陆见闻录', icon: 'seedling', style: 'green',  url: 'https://ff14.org/' },
      { name: '灰机中文WIKI',           style: 'grey',    url: 'https://ff14.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' },
      { name: '加兰德数据库',           icon: 'database', style: 'orange', url: 'https://garlandtools.cn/' },
      { name: 'GamerEscape WIKI',       style: 'basic',   url: 'https://ffxiv.gamerescape.com/wiki/Main_Page' },
      { name: 'ERIONES',                style: 'basic',   url: 'https://eriones.com/' },
      { name: '俺Tools',                style: 'basic',   url: 'http://ffxiv.es.exdreams.net/' },
    ],
  },
  {
    id: 'community',
    tab: 'general',
    name: '玩家交流',
    links: [
      { name: 'NGA艾欧泽亚',              style: 'basic',  url: 'https://bbs.nga.cn/thread.php?fid=-362960' },
      { name: 'NGA幻想科技',              style: 'basic',  url: 'https://bbs.nga.cn/thread.php?stid=20425950', thirdParty: true },
      { name: '百度FF14贴吧',             style: 'basic',  url: 'https://tieba.baidu.com/f?kw=ff14&ie=utf-8&tp=0' },
      { name: '石之家',                   style: 'yellow', url: 'https://ff14risingstones.web.sdo.com/pc/index.html#/post' },
      { name: 'Reddit/FFXIV',   icon: 'reddit', style: 'orange', url: 'https://www.reddit.com/r/ffxiv/' },
      { name: '以太之光广场',   icon: 'weibo',  style: 'basic',  url: 'https://weibo.com/u/7755458431' },
    ],
  },
  {
    id: 'youtubers',
    tab: 'general',
    name: '视频UP主',
    links: [
      { name: '菓子君Okashi',    style: 'olive', url: 'https://space.bilibili.com/932340/video' },
      { name: '苏帕酱噗',         style: 'basic', url: 'https://space.bilibili.com/25787773' },
      { name: 'MMW',              style: 'red',   url: 'https://space.bilibili.com/1578887' },
      { name: '子言姐姐',         style: 'basic', url: 'https://space.bilibili.com/293917/video' },
      { name: '苦茶子',           style: 'blue',  url: 'https://space.bilibili.com/359741675/video' },
      { name: '顾跑跑',           style: 'basic', url: 'https://space.bilibili.com/1783244/video' },
      { name: 'Zafir的职业攻略', style: 'basic', url: 'https://space.bilibili.com/23105654/lists/3736677?type=season' },
      { name: '叫我m酱',          style: 'pink',  url: 'https://space.bilibili.com/143567' },
      { name: '洒金笺',           style: 'basic', url: 'https://b23.tv/WA0Osni' },
    ],
  },
  {
    id: 'combat-regular',
    tab: 'combat',
    name: '常规副本',
    links: [
      { name: 'XivStrat攻略站', style: 'basic', url: 'https://xivstrat.cn/' },
      { name: '配装计算器',          style: 'basic',  url: 'https://gearing.ffsusu.com/' },
      { name: '豆芽站-副本文字攻略',  style: 'green',  url: 'https://ff14.org/duty/' },
      { name: 'CN FFLogs',           style: 'basic',  url: 'https://cn.fflogs.com/' },
      { name: '警察网',              style: 'basic',  url: 'https://xivanalysis.com/' },
      { name: 'TigerACT',            icon: 'bolt',   style: 'teal',   url: 'https://github.com/zhui-zi/TigerACT', thirdParty: true },
      { name: '呆萌ACT',             style: 'basic',  url: 'https://act.diemoe.net/', thirdParty: true },
      { name: '咖啡ACT',             style: 'basic',  url: 'https://www.ffcafe.cn/act/', thirdParty: true },
      { name: 'ACT日志解析',         style: 'orange', url: 'https://parser.ffxiv.cyou/', thirdParty: true },
      { name: '导随记录',            style: 'basic',  url: 'https://dlog.luyulight.cn/' },
      { name: '招募查询',            style: 'basic',  url: 'https://xivpf.ff14.xin/' },
      { name: 'NGA幻想书库',         style: 'wheat',  url: 'https://bbs.nga.cn/thread.php?fid=698' },
    ],
  },
  {
    id: 'combat-general',
    tab: 'combat',
    name: '战斗综合',
    links: [
      { name: 'Faloop!国际服狩猎工具',    style: 'basic',  url: 'https://faloop.app/' },
      { name: 'OtterBot狩猎时钟',  icon: 'clock', style: 'green', url: 'https://xn--v9x.net/hunt/sonar/', thirdParty: true },
      { name: '常见野外大型怪物&Fate解明', style: 'blue',   url: 'https://ffxiv.annangela.cn/introduction.html' },
      { name: 'ACT狩猎平台银山雀儿', icon: 'bird', style: 'teal',  url: 'https://bbs.nga.cn/read.php?tid=31936161', thirdParty: true },
      { name: 'PVP入门指南',              style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=15134226' },
      { name: '青魔法师技能学习攻略',     style: 'basic',  url: 'https://thewakingsands.github.io/blue-mage/' },
      { name: '死灵术士心得攻略',         style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=22630278' },
      { name: '5v5水晶冲突PVP指北',      style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=32454519' },
      { name: '灭本限时奖励',            style: 'basic',  url: 'https://uptime.ff14.xin/' },
    ],
  },
  {
    id: 'weapons',
    tab: 'combat',
    name: '特殊场景探索',
    links: [
      { name: '特殊场景探索群号汇总', style: 'basic', url: 'https://docs.qq.com/sheet/DVnZ1UXpRVnhyenVt?nlc=1&tab=BB08J2' },
      { name: '古武&魂武流程攻略', style: 'basic', url: 'https://bbs.nga.cn/read.php?tid=13014248' },
      { name: 'Eureka Tracker',    style: 'basic', url: 'https://ffxiv-eureka.com/' },
      { name: '博兹雅监控板',      style: 'basic', url: 'https://bzy.mocca-works.site/#/' },
      { name: '义军武器攻略',      style: 'basic', url: 'https://bbs.nga.cn/read.php?tid=21672716' },
      { name: '扎杜诺尔高原攻略',  style: 'basic', url: 'https://bbs.nga.cn/read.php?tid=26953760' },
      { name: '贡希尔德神庙攻略',  style: 'basic', url: 'https://bbs.nga.cn/read.php?tid=26397957' },
      { name: '幻境武器·新月岛攻略', style: 'basic', url: 'https://bbs.nga.cn/read.php?tid=44642200' },
      { name: '新月岛追踪器',      style: 'basic', url: 'https://tracker.xivstats.com/' },
      { name: '新月岛魔法罐助手',  style: 'violet', url: 'https://bbs.nga.cn/read.php?tid=47249856' },
      { name: '新月岛萌新指南',      style: 'basic', url: 'https://docs.qq.com/doc/DVk5jZnNoTGFBREpC' },
    ],
  },
  {
    id: 'crafting-gathering',
    tab: 'crafting',
    name: '生产采集',
    links: [
      { name: '配方计算器',   icon: 'calc',  style: 'basic',  url: 'https://5p.nbbjack.com/#/cal' },
      { name: '赐福计算器',   icon: 'calc',  style: 'basic',  url: 'https://5p.nbbjack.com/#/blessed' },
      { name: '工坊计算器',   icon: 'calc',  style: 'basic',  url: 'https://5p.nbbjack.com/#/workshop' },
      { name: '无人岛工坊模拟器',            style: 'basic',  url: 'https://island.ffxiv.cyou/#/' },
      { name: '天钢工具攻略',              style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=21672716' },
      { name: '潜水艇攻略',                style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=23490578' },
      { name: 'Teamcraft工具箱',           style: 'basic',  url: 'https://ffxivteamcraft.com/' },
      { name: 'Universalis', icon: 'coins', style: 'basic',  url: 'https://universalis.app/' },
      { name: '晓月之捕鱼人攻略',          style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=31057563' },
      { name: '鱼糕',         icon: 'fish', style: 'purple', url: 'https://fish.ffmomola.com/#/' },
      { name: '饥饿的猫',     icon: 'cat',  style: 'basic',  url: 'https://cn.ff14angler.com/' },
      { name: '6.0海钓冲分攻略',           style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=32005314' },
      { name: 'susu采集时钟',              style: 'basic',  url: 'https://caiji.ffxiv.cn/#/' },
      { name: '无人岛攻略',               style: 'green',  url: 'https://ngabbs.com/read.php?tid=33192114' },
      { name: '无人岛每周作业',            style: 'basic',  url: 'https://ngabbs.com/thread.php?authorid=25868132' },
      { name: '素素无人岛',               style: 'blue',   url: 'https://wrd.ffxiv.cn/' },
      { name: '宇宙探索攻略',             style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=43895399' },
      { name: '宇宙天气预报',             style: 'basic',  url: 'https://wks.ff14.xin/' },
      { name: '罗薇娜的手抄本',           style: 'basic',  url: 'https://www.ff14pvp.top/#/' },
    ],
  },
  {
    id: 'gold-saucer',
    tab: 'life',
    name: '金碟游乐场',
    links: [
      { name: '刮刮乐工具',     style: 'basic',  url: 'http://super-aardvark.github.io/yuryu/' },
      { name: '时尚品鉴攻略',   icon: 'shirt',   style: 'yellow', url: 'https://docs.qq.com/sheet/DY2lCeEpwemZESm5q?tab=dewveu' },
      { name: '九宫幻卡一览',   style: 'basic',  url: 'https://arrtripletriad.com/cn/huan-ka-yi-lan' },
      { name: '萌宠之王攻略',   style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=21729311' },
      { name: '陆行鸟赛跑攻略', style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=9798047' },
    ],
  },
  {
    id: 'housing',
    tab: 'life',
    name: '房屋装修',
    links: [
      { name: '艾欧泽亚装修办',  icon: 'weibo', style: 'basic',  url: 'https://weibo.com/Eorzkea' },
      { name: '住宅区数据库',    icon: 'home',  style: 'basic',  url: 'https://cn.ff14housing.com/' },
      { name: '栽培手册',                       style: 'basic',  url: 'https://www.ffxivgardening.com/index.php?lang=zh_CN.UTF-8' },
      { name: '暖暖房产位置攻略',               style: 'basic',  url: 'https://bbs.nga.cn/read.php?tid=14342924' },
      { name: 'Housing Snap',                   style: 'brown',  url: 'https://housingsnap.com/' },
      { name: '艾欧泽亚售楼中心',               style: 'pink',   url: 'https://house.ffxiv.cyou/#/' },
    ],
  },
  {
    id: 'glamour',
    tab: 'life',
    name: '摄影幻化',
    links: [
      { name: '光之收藏家',           icon: 'dice',     style: 'blue',  url: 'https://ff14risingstones.web.sdo.com/pc/index.html#/glamour' },
      { name: 'Eorzea Collection',    style: 'red',   url: 'https://ffxiv.eorzeacollection.com/' },
      { name: 'mirapi snap',          style: 'basic', url: 'https://mirapri.com/' },
      { name: '艾欧泽亚地理频道',     icon: 'mountain', style: 'basic', url: 'https://weibo.com/ffxivnge' },
      { name: '外观装备检索 FFXIV Collection', style: 'basic', url: 'https://www.ffxivcollection.com/' },
      { name: '兵装图鉴',             style: 'basic', url: 'https://bbs.nga.cn/read.php?tid=20459393' },
      { name: 'TexTools',             style: 'basic', url: 'https://www.ffxiv-textools.net/', thirdParty: true },
      { name: '摄影工具 Anamnesis',   style: 'blue',  url: 'https://github.com/imchillin/Anamnesis', thirdParty: true },
      { name: 'XIV Mod Archive',      icon: 'mod',    style: 'basic', url: 'https://www.xivmodarchive.com/', thirdParty: true },
      { name: 'Heliosphere',                          style: 'basic', url: 'https://heliosphere.app/', thirdParty: true },
    ],
  },
  {
    id: 'practical-tools',
    tab: 'general',
    name: '实用小工具',
    links: [
      { name: '素素辣鸡排',           style: 'red',   url: 'https://tools.ffxiv.cn/lajipai/index.html' },
      { name: 'むーむーのネタ帳',     style: 'basic', url: 'https://ff14moomoo.com/' },
      { name: '天气查询',             icon: 'sun',    style: 'basic', url: 'https://asvel.github.io/ffxiv-weather/' },
      { name: '探索笔记时钟',         style: 'basic', url: 'https://annangela.github.io/FFXIVSightseeingGuide/#/' },
      { name: '光之演奏家',           style: 'basic', url: 'https://fffff.games/' },
      { name: '网页战术板',           style: 'basic', url: 'https://plan.xivstrat.cn/' },
      { name: 'XIVLauncher',          icon: 'star',   style: 'blue',  url: 'https://ottercorp.github.io/', thirdParty: true },
      { name: '獭窝',                 icon: 'otter',  style: 'brown', url: 'http://xn--v9x.net/', thirdParty: true },
      { name: '零的库链',             style: 'navy',  url: 'https://wiki.ask0.cc/', thirdParty: true },
      { name: 'PostNamazu',           style: 'basic', url: 'https://github.com/Natsukage/PostNamazu', thirdParty: true },
      { name: '獭爹の工具箱',         icon: 'otter',  style: 'basic', url: 'https://file.bluefissure.com/FFXIV/', thirdParty: true },
      { name: '塔塔露国际服翻译插件', style: 'basic', url: 'https://bbs.nga.cn/read.php?tid=30399830&rand=953', thirdParty: true },
      { name: '宝宝椅',               style: 'basic', url: 'https://www.123865.com/s/1xRXjv-n9qBH', thirdParty: true },
    ],
  },
]

export function getVisibleCategories(showThirdParty) {
  if (showThirdParty) return categories
  return categories
    .map(cat => ({
      ...cat,
      links: cat.links.filter(link => !link.thirdParty),
    }))
    .filter(cat => cat.links.length > 0)
}
