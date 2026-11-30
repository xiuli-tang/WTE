// 「今天吃什么」全场景美食盲盒 & 食格原型数据库 v3
// 包含：
// 1. 详尽灵感名 (name) + 外卖极简搜索词 (shortName) 一键切换
// 2. 零输入可选多维感知器（体感温度 / 窗外天气 / 此刻心情）权重映射
// 3. MBTI / 星盘式「食格原型」(Archetype) 身份编码、群体归属比例与心理共鸣解读
// 4. 16大品类（1人独享10类 + 多人欢聚6类），90+道美食

window.WHAT_TO_EAT_DATA = {
  scenarios: [
    { id: 'after-school', label: '放学后', icon: '🎒', tagline: '下课铃响后的第一口治愈，热乎、管饱、松一口气' },
    { id: 'quick-lunch', label: '清爽快午餐', icon: '🌿', tagline: '利落出餐不等待，吃完神清气爽不犯困' },
    { id: 'late-night', label: '深夜食堂', icon: '🌙', tagline: '夜色温柔，用一口鲜香接住一天的疲惫' },
    { id: 'rainy-day', label: '微凉雨天', icon: '🌧️', tagline: '窗外淅沥，面前咕嘟冒泡，从胃暖到指尖' },
    { id: 'light-healthy', label: '轻盈无负担', icon: '🥑', tagline: '清爽鲜甜高蛋白，吃得干净也吃得满足' },
    { id: 'weekend-hangout', label: '周末慢享', icon: '🎈', tagline: '不赶时间的松弛时刻，值得好好吃顿喜欢的' },
    { id: 'treat-yourself', label: '犒劳大餐', icon: '✨', tagline: '今天辛苦了，点一份加满料的招牌奖励自己' },
    { id: 'budget-smart', label: '平价宝藏', icon: '🪙', tagline: '街头巷尾最扎实熨帖的高性价比美味' }
  ],

  dinerPresets: [
    { count: 1, label: '1人独享', sublabel: '专属一人食格' },
    { count: 2, label: '2人同行', sublabel: '双人默契同频' },
    { count: 4, label: '3–4人小聚', sublabel: '好友围桌分享' },
    { count: 6, label: '5人+欢聚', sublabel: '热闹圆桌盛宴' }
  ],

  // 完全可选的轻量多选维度（可爱贴纸按钮 · 右侧可展开/收起）
  vibeDimensions: {
    temperature: {
      label: '今日体感',
      badgeIcon: '🌡️',
      options: [
        { id: 'cold', icon: '🧣', shortLabel: '冷飕飕哒', label: '🧣 冷飕飕哒', tone: 'sky', boostTags: ['warm', 'broth', 'claypot'], resonancePhrase: '带着一丝凉意的空气里，身体正在本能地呼唤滚烫的热源' },
        { id: 'cool', icon: '🍃', shortLabel: '微凉舒服', label: '🍃 微凉舒服', tone: 'mint', boostTags: ['warm', 'savory', 'rice'], resonancePhrase: '微凉清爽的温度，最适合用醇厚温润的香气把幸福感拉满' },
        { id: 'warm', icon: '🌼', shortLabel: '暖洋洋哒', label: '🌼 暖洋洋哒', tone: 'amber', boostTags: ['savory', 'fresh', 'noodle'], resonancePhrase: '不冷不热的舒展天气，味蕾渴望层次分明又不沉重的滋味' },
        { id: 'hot', icon: '🧊', shortLabel: '想吃清爽', label: '🧊 想吃清爽', tone: 'aqua', boostTags: ['fresh', 'zesty', 'light'], resonancePhrase: '略带燥意的体感下，清爽开胃的酸香或轻盈鲜甜最能一秒唤醒你' }
      ]
    },
    weather: {
      label: '窗外小天气',
      badgeIcon: '🌤️',
      options: [
        { id: 'sunny', icon: '☀️', shortLabel: '晴空朵朵', label: '☀️ 晴空朵朵', tone: 'amber', boostTags: ['fresh', 'crispy', 'savory'], resonancePhrase: '明朗的光线让感官格外敏锐，适合色泽诱人、香气明快的食物' },
        { id: 'cloudy', icon: '☁️', shortLabel: '云朵软绵', label: '☁️ 云朵软绵', tone: 'lavender', boostTags: ['rice', 'savory', 'noodle'], resonancePhrase: '柔和安静的天色下，一顿踏实温厚的碳水是最好的情绪锚点' },
        { id: 'rainy', icon: '🌧️', shortLabel: '淅沥小雨', label: '🌧️ 淅沥小雨', tone: 'sky', boostTags: ['broth', 'claypot', 'warm'], resonancePhrase: '雨声白噪音天生适合配着升腾的热气，把潮湿隔绝在碗外' },
        { id: 'breezy', icon: '🎐', shortLabel: '微风吹拂', label: '🎐 微风吹拂', tone: 'mint', boostTags: ['wok', 'noodle', 'street'], resonancePhrase: '起风的时刻最容易勾起街头烟火气的馋虫，跟着香气走准没错' }
      ]
    },
    mood: {
      label: '此刻小心情',
      badgeIcon: '💭',
      options: [
        { id: 'recharge', icon: '🔋', shortLabel: '急需回血', label: '🔋 急需回血', tone: 'mint', boostTags: ['rice', 'warm', 'savory'], resonancePhrase: '你已经高效运转了太久，现在不需要费力思考，只需要被扎实饱满的能量稳稳接住' },
        { id: 'craving', icon: '🌶️', shortLabel: '嘴馋想炫', label: '🌶️ 嘴馋想炫', tone: 'coral', boostTags: ['zesty', 'wok', 'street'], resonancePhrase: '平淡的节奏关不住你活跃的感官，你需要一记鲜香热辣的风味火花' },
        { id: 'gentle', icon: '🧸', shortLabel: '求个抱抱', label: '🧸 求个抱抱', tone: 'pink', boostTags: ['broth', 'warm', 'soft'], resonancePhrase: '此刻的你内心柔软而细腻，温润顺滑、不带攻击性的美味最懂你的胃' },
        { id: 'chill', icon: '🫧', shortLabel: '脑袋放空', label: '🫧 脑袋放空', tone: 'sky', boostTags: ['noodle', 'fresh', 'light'], resonancePhrase: '卸下紧绷的目标感后，轻快利落的一餐会让你找回久违的自在呼吸' },
        { id: 'celebrate', icon: '🎀', shortLabel: '犒劳自己', label: '🎀 犒劳自己', tone: 'lavender', boostTags: ['claypot', 'feast', 'savory'], resonancePhrase: '认真度过今天的你值得一份带点仪式感的偏爱，每一口都是给自己的勋章' }
      ]
    }
  },

  categories: [
    // =====================================================
    // 一人食核心 10 大品类（minDiners: 1）
    // =====================================================
    {
      id: 'rice-noodles',
      name: '米粉米线',
      shortName: '米粉米线',
      icon: '🍜',
      art: 'assets/art-noodles.jpg',
      vibeTags: ['broth', 'zesty', 'warm', 'noodle'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'budget-smart', 'light-healthy'],
      archetype: {
        code: 'SLRP · 灵动水象',
        title: '雾气里的感官浪漫家',
        quadrant: '星云汤粉象限',
        tribeShare: '8.6%',
        tagline: '外柔内韧，再乱的日常也能在一口鲜汤滑粉里找回轻盈节奏。',
        mirror: '你对生活细节有着天然的敏锐度，讨厌生硬沉闷的套路。滑溜弹牙的米粉与浓郁热汤的组合，恰好契合你“看似随和柔软、内心自有主张”的食格磁场。',
        hiddenTrait: '隐藏特质：你往往在喝下第一口热汤的3秒内就能瞬间卸下防备，属于典型的“味觉高共情体质”。'
      },
      dishes: [
        { id: 'rn-1', shortName: '番茄肥牛米线', name: '浓汤番茄肥牛米线', subtitle: '鲜熬番茄红汤 · 肥牛卷吸满酸甜汁水 · 滑嫩米线', prepTime: '8分钟', spice: '不辣', tags: ['酸甜开胃', '连汤喝光'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '外卖备注或加购一份响铃卷，浸汤3秒绝美。' },
        { id: 'rn-2', shortName: '牛肉米粉', name: '原汤大片牛肉米粉', subtitle: '牛骨慢熬清亮原汤 · 软烂牛腱切片 · 新鲜香菜青蒜', prepTime: '8分钟', spice: '微辣可选', tags: ['醇厚原汤', '元气回血'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '加一勺糊辣椒面和酸豆角更地道。' },
        { id: 'rn-3', shortName: '螺蛳粉', name: '柳州炸蛋螺蛳粉', subtitle: '酸笋螺蛳鲜辣汤底 · 酥脆虎皮炸蛋吸满汤汁 · 腐竹花生', prepTime: '10分钟', spice: '中辣', tags: ['灵魂炸蛋', '酸辣快乐'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '必加虎皮炸蛋，配冰豆奶解辣封神。' },
        { id: 'rn-4', shortName: '过桥米线', name: '云南菌香过桥米线', subtitle: '滚烫鸡油清汤现烫 · 嫩肉片、鹌鹑蛋与时令菌蔬', prepTime: '11分钟', spice: '不辣', tags: ['仪式感满格', '鲜掉眉毛'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself', 'weekend-hangout'], pairing: '先喝一口清鸡汤，鲜甜直达心底。' },
        { id: 'rn-5', shortName: '酸菜鱼米线', name: '金汤酸菜鱼片米线', subtitle: '无刺嫩滑黑鱼片 · 老坛酸菜金汤 · 爽脆豆芽打底', prepTime: '10分钟', spice: '微辣', tags: ['嫩滑无刺', '金汤开胃'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself', 'light-healthy'], pairing: '加一份金针菇吸收酸爽金汤。' },
        { id: 'rn-6', shortName: '花溪牛肉粉', name: '贵州花溪牛肉粉', subtitle: '花椒清香牛骨汤 · 卤牛肉丁与泡莲花白 · 劲道圆粉', prepTime: '8分钟', spice: '微辣', tags: ['清爽鲜香', '地道风味'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '脆爽泡酸萝卜丁一定要多加。' },
        { id: 'rn-7', shortName: '桂林米粉', name: '桂林脆皮锅烧卤菜粉', subtitle: '秘制浓香卤水干拌 · 酥脆锅烧肉与卤牛肉 · 酸笋花生米', prepTime: '6分钟', spice: '微辣', tags: ['先拌后喝汤', '酥脆锅烧'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '干拌吃到底留两口倒骨头汤一秒变汤粉。' },
        { id: 'rn-8', shortName: '花甲粉', name: '锡纸蒜蓉花甲米线', subtitle: '肥美花甲 · 蒜蓉粉丝金针菇同煮 · 鲜甜微辣', prepTime: '11分钟', spice: '微辣', tags: ['蒜香海鲜', '热乎烫嘴'], scenarios: ['after-school', 'late-night', 'rainy-day', 'weekend-hangout'], pairing: '吸满蒜蓉海鲜汁的米线最过瘾。' },
        { id: 'rn-9', shortName: '酸辣粉', name: '手工酸辣红薯粉', subtitle: '陈醋红油花生碎 · 软糯劲道红薯粉 · 杂酱肉臊', prepTime: '7分钟', spice: '中辣', tags: ['酸辣开胃', '糯韧弹牙'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '顺手点个酥皮肉夹馍组成黄金搭档。' },
        { id: 'rn-10', shortName: '鸡汤米线', name: '松茸菌菇土鸡米线', subtitle: '姬松茸竹荪慢炖鸡汤 · 手撕嫩鸡丝 · 温润清甜', prepTime: '9分钟', spice: '不辣', tags: ['温润养胃', '轻盈无负担'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '加一颗卤蛋，温和滋养毫无负担。' }
      ]
    },
    {
      id: 'regular-noodles',
      name: '面条铺子',
      shortName: '面条',
      icon: '🥢',
      art: 'assets/art-noodles.jpg',
      vibeTags: ['noodle', 'savory', 'warm'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: 'WHEAT · 麦香守序者',
        title: '清醒温热的质感主义者',
        quadrant: '本真碳水象限',
        tribeShare: '9.2%',
        tagline: '看似好说话，实则对“火候与筋道”有着绝不将就的内心标尺。',
        mirror: '你不喜欢浮夸虚头巴脑的东西，偏爱经得起时间检验的扎实滋味。一碗根根挂满酱汁或浸在醇汤里的好面，正如你本人——干脆利落，却暗藏绵长回甘。',
        hiddenTrait: '隐藏特质：面对选择困难时其实心里早有答案，你只是需要一个充满仪式感的确认。'
      },
      dishes: [
        { id: 'nd-1', shortName: '葱油拌面', name: '老上海葱油开洋拌面', subtitle: '慢熬焦糖葱油 · 鲜香虾米 · 甜咸酱汁裹满细面', prepTime: '7分钟', spice: '不辣', tags: ['葱香扑鼻', '利落干拌'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一块炸猪排和荷包蛋是顶配吃法。' },
        { id: 'nd-2', shortName: '红烧牛肉面', name: '台式红烧半筋半肉牛肉面', subtitle: '软糯牛筋与入味牛腱 · 浓郁红烧原汤 · 手工面', prepTime: '9分钟', spice: '微辣', tags: ['大块吃肉', '浓汤治愈'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself', 'weekend-hangout'], pairing: '加一勺酸菜提鲜解腻。' },
        { id: 'nd-3', shortName: '重庆小面', name: '重庆豌杂小面', subtitle: '绵密耙豌豆 · 鲜炒杂酱肉臊 · 椒麻红油碱水面', prepTime: '7分钟', spice: '中辣', tags: ['干溜浓香', '街头王者'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '选“干溜微辣”加煎蛋最懂行。' },
        { id: 'nd-4', shortName: '西红柿鸡蛋面', name: '番茄滑蛋手擀面', subtitle: '沙瓤番茄浓汁 · 蓬松嫩炒蛋 · 筋道手擀面', prepTime: '8分钟', spice: '不辣', tags: ['家常温暖', '酸甜浓汁'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '宽面条挂满番茄鸡蛋卤超治愈。' },
        { id: 'nd-5', shortName: '鲜虾云吞面', name: '港式鲜虾云吞竹升面', subtitle: '整颗爽脆鲜虾云吞 · 大地鱼清甜高汤 · 弹牙细面', prepTime: '8分钟', spice: '不辣', tags: ['虾肉饱满', '轻快不腻'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'light-healthy', 'treat-yourself'], pairing: '云吞蘸一点红醋更显虾肉鲜甜。' },
        { id: 'nd-6', shortName: '油泼面', name: '陕西油泼辣子扯面', subtitle: '滚油现泼秦椒蒜末 · 宽厚劲道手工扯面 · 脆豆芽', prepTime: '8分钟', spice: '微辣', tags: ['滋啦油香', '筋道过瘾'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '趁热迅速拌开，蒜香辣香直冲鼻尖。' },
        { id: 'nd-7', shortName: '宜宾燃面', name: '四川宜宾芽菜燃面', subtitle: '油亮干拌 · 宜宾芽菜花生碎与肉末 · 香脆麻辣', prepTime: '7分钟', spice: '中辣', tags: ['芽菜脆香', '重口福音'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一碗清淡菜汤一口面一口汤。' },
        { id: 'nd-8', shortName: '苏式焖肉面', name: '苏式大肉汤面', subtitle: '入口即化五花焖肉 · 清澈鲜醇骨汤 · 细面', prepTime: '8分钟', spice: '不辣', tags: ['江南雅致', '温润鲜醇'], scenarios: ['quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '把焖肉埋进热汤底10秒化开油脂最香。' },
        { id: 'nd-9', shortName: '鸡丝凉面', name: '麻酱鸡丝凉面', subtitle: '醇香芝麻花生酱 · 嫩滑鸡胸丝黄瓜丝 · 蒜水陈醋', prepTime: '6分钟', spice: '微辣可选', tags: ['清爽浓郁', '极速上桌'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '淋半勺辣椒油瞬间注入灵魂。' },
        { id: 'nd-10', shortName: '黄鱼面', name: '雪菜黄鱼煨面', subtitle: '奶白鲜鱼高汤 · 去骨嫩滑黄鱼片 · 雪里蕻煨面', prepTime: '12分钟', spice: '不辣', tags: ['奶白鲜汤', '落胃暖心'], scenarios: ['rainy-day', 'late-night', 'treat-yourself', 'weekend-hangout'], pairing: '微凉时刻先喝两大口奶白鱼汤。' }
      ]
    },
    {
      id: 'braised-rice',
      name: '卤肉烩饭',
      shortName: '卤味盖饭',
      icon: '🍛',
      art: 'assets/art-rice.jpg',
      vibeTags: ['rice', 'savory', 'warm'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'budget-smart', 'late-night'],
      archetype: {
        code: 'GLAZE · 踏实浪漫派',
        title: '慢火笃定的能量收藏家',
        quadrant: '琥珀米食象限',
        tribeShare: '10.4%',
        tagline: '比起虚无缥缈的惊喜，你更相信浓汁裹满白米饭那种稳稳的幸福。',
        mirror: '你是一个靠谱且有温度的人，习惯默默把事情扛下来。此刻你的身体正需要醇厚卤汁与粒粒热米饭的黄金配比，给你最直接、最不拐弯抹角的安全感。',
        hiddenTrait: '隐藏特质：只要碗里最后一口饭还裹着肉汁卤蛋，今天受过的所有小委屈都能原地和解。'
      },
      dishes: [
        { id: 'br-1', shortName: '卤肉饭', name: '台式古早味卤肉饭', subtitle: '手切五花肉丁慢卤胶质 · 卤蛋油葱酥 · 黄萝卜片', prepTime: '5分钟', spice: '不辣', tags: ['胶质满满', '拌饭之神'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '把卤蛋压碎和肉燥一起拌匀开炫。' },
        { id: 'br-2', shortName: '黄焖鸡米饭', name: '招牌黄焖鸡米饭', subtitle: '鲜嫩带骨鸡腿肉 · 绵软土豆香菇 · 浓稠酱汤泡饭', prepTime: '11分钟', spice: '微辣', tags: ['国民下饭王', '浓汁泡饭'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '加一份宽粉或金针菇吸饱汤汁。' },
        { id: 'br-3', shortName: '烧鸭叉烧饭', name: '广式叉烧拼脆皮烧鸭饭', subtitle: '焦香蜜汁叉烧 · 脆皮多汁烧鸭 · 酸梅酱与豉油', prepTime: '6分钟', spice: '不辣', tags: ['双拼满足', '甜咸交织'], scenarios: ['after-school', 'quick-lunch', 'treat-yourself', 'weekend-hangout'], pairing: '烧鸭蘸酸梅酱，米饭多淋一点烧腊汁。' },
        { id: 'br-4', shortName: '猪脚饭', name: '隆江招牌猪脚饭', subtitle: '软糯脱骨卤猪肘 · 肥而不腻 · 酸菜与卤豆干', prepTime: '5分钟', spice: '不辣', tags: ['糯叽叽胶原', '极致性价比'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '让老板多浇一勺卤汁配蒜蓉辣椒醋。' },
        { id: 'br-5', shortName: '萝卜牛腩饭', name: '柱侯萝卜焖牛腩饭', subtitle: '牛坑腩慢焖酥软 · 清甜白萝卜 · 浓稠柱侯酱香', prepTime: '8分钟', spice: '不辣', tags: ['酥烂入味', '港式经典'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself'], pairing: '配一杯冰镇冻柠茶清爽解腻。' },
        { id: 'br-6', shortName: '咖喱猪排饭', name: '黄金厚切咖喱猪排饭', subtitle: '现炸酥脆猪排 · 温和醇厚咖喱 · 滑嫩欧姆蛋', prepTime: '11分钟', spice: '不辣', tags: ['酥脆爆汁', '浓郁咖喱'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '一半猪排裹满咖喱，一半留着咔滋脆。' },
        { id: 'br-7', shortName: '日式肥牛饭', name: '温泉蛋日式肥牛饭', subtitle: '甜咸寿喜风味洋葱肥牛 · 流心温泉蛋 · 海苔丝', prepTime: '6分钟', spice: '不辣', tags: ['流心裹饭', '利落快餐'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '戳破温泉蛋裹着肥牛红姜丝一口闷。' },
        { id: 'br-8', shortName: '照烧鸡腿饭', name: '蜜汁照烧鸡腿饭', subtitle: '整块去骨煎鸡腿 · 甜醇照烧酱 · 时令鲜蔬', prepTime: '8分钟', spice: '不辣', tags: ['大口嫩肉', '零踩雷'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '焦香鸡皮配热米饭老少皆宜。' },
        { id: 'br-9', shortName: '滑蛋牛肉饭', name: '黑椒牛柳滑蛋饭', subtitle: '嫩滑牛柳 · 半熟牛奶滑蛋铺底 · 黑椒洋葱汁', prepTime: '9分钟', spice: '微辣', tags: ['丝滑浓香', '茶餐厅人气'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '滑蛋与黑椒汁拌饭丝滑到不用嚼。' }
      ]
    },
    {
      id: 'claypot-dishes',
      name: '煲仔砂锅',
      shortName: '煲仔砂锅',
      icon: '🍲',
      art: 'assets/art-claypot.jpg',
      vibeTags: ['claypot', 'warm', 'savory', 'broth'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: 'EMBER · 慢热宝藏家',
        title: '外冷内炽的烟火守艺人',
        quadrant: '暖炉陶土象限',
        tribeShare: '6.8%',
        tagline: '值得等待的人与食物一样，掀开盖子那秒总有焦香滚烫的惊喜。',
        mirror: '你属于典型的“慢热但长情”体质，不轻易表露情绪，内心却藏着极高的热忱。陶锅蓄满热力、锅底结出金黄脆锅巴的过程，就是你此刻最同频的治愈仪式。',
        hiddenTrait: '隐藏特质：对“滋滋作响”的声音和焦脆边缘有着迷之执着，那是你独享的解压开关。'
      },
      dishes: [
        { id: 'cp-1', shortName: '腊味煲仔饭', name: '广式腊味双拼煲仔饭', subtitle: '酒香腊肠腊肉渗入丝苗米 · 黄金脆锅巴 · 甜豉油', prepTime: '14分钟', spice: '不辣', tags: ['黄金脆锅巴', '油脂焦香'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '淋上甜豉油焖30秒再掀盖，锅巴最酥脆。' },
        { id: 'cp-2', shortName: '窝蛋牛肉煲仔饭', name: '窝蛋嫩牛肉煲仔饭', subtitle: '滑嫩陈皮牛肉 · 趁热拌入生鸡蛋 · 焦香锅巴饭', prepTime: '14分钟', spice: '不辣', tags: ['蛋液裹饭', '香气炸裂'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '趁砂锅余温把蛋液葱花迅速拌开。' },
        { id: 'cp-3', shortName: '肥牛粉丝煲', name: '金针菇肥牛粉丝砂锅', subtitle: '浓郁骨汤微辣底 · 肥牛响铃卷冻豆腐与龙口粉丝', prepTime: '10分钟', spice: '微辣', tags: ['咕嘟冒泡', '放学暖胃'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '粉丝吸满骨汤，配一小碗米饭绝佳。' },
        { id: 'cp-4', shortName: '鲜虾粉丝煲', name: '蒜蓉开背虾粉丝煲', subtitle: '金银蒜蓉爆香 · Q弹大虾仁 · 鲜甜虾油粉丝底', prepTime: '13分钟', spice: '不辣', tags: ['蒜香浓郁', '犒劳优选'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '底下的蒜香粉丝比大虾还要抢手。' },
        { id: 'cp-5', shortName: '啫啫鸡煲', name: '广式啫啫滑鸡煲', subtitle: '猛火砂锅生啫 · 干葱整蒜焦香 · 鸡肉嫩滑滋滋响', prepTime: '13分钟', spice: '微辣可选', tags: ['锅气巅峰', '极度下饭'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '配白米饭能轻松吃下整整一碗。' },
        { id: 'cp-6', shortName: '海鲜豆腐汤饭', name: '韩式海鲜嫩豆腐汤锅饭', subtitle: '蛤蜊鲜虾辣汤 · 一舀即化嫩豆腐 · 溏心蛋配米饭', prepTime: '11分钟', spice: '微辣', tags: ['热辣鲜爽', '低脂暖身'], scenarios: ['after-school', 'rainy-day', 'late-night', 'light-healthy'], pairing: '一口热辣嫩豆腐配一口海苔米饭。' },
        { id: 'cp-7', shortName: '砂锅丸子煲', name: '酥肉白菜丸子砂锅煲', subtitle: '现炸小酥肉浸软 · 手打肉丸甜白菜 · 胡椒浓白汤', prepTime: '10分钟', spice: '不辣', tags: ['家常治愈', '鲜暖胡椒香'], scenarios: ['after-school', 'rainy-day', 'budget-smart', 'late-night'], pairing: '白胡椒浓汤喝完额头微微发汗超舒坦。' }
      ]
    },
    {
      id: 'stir-fries',
      name: '现炒盖码',
      shortName: '现炒盖饭',
      icon: '🥘',
      art: 'assets/art-wok.jpg',
      vibeTags: ['wok', 'zesty', 'rice', 'savory'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: 'FLAME · 炽热行动派',
        title: '追逐镬气的鲜活生活家',
        quadrant: '烈火快意象限',
        tribeShare: '9.5%',
        tagline: '拒绝温吞预制，唯有大铁锅腾起火苗的鲜活锅气最配你的生命力。',
        mirror: '你骨子里带着爽朗直接的少年气，厌倦千篇一律的机械感。现点现炒、热油爆香直接盖在热米饭上的痛快劲儿，能瞬间点燃你身体里的多巴胺。',
        hiddenTrait: '隐藏特质：做决定一旦找到感觉就绝不拖泥带水，干饭速度和执行力一样一流。'
      },
      dishes: [
        { id: 'sf-1', shortName: '辣椒炒肉饭', name: '湘式辣椒炒肉盖码饭', subtitle: '螺丝椒拍扁干煸虎皮 · 土猪肉片 · 豆豉酱油香', prepTime: '8分钟', spice: '中辣', tags: ['现炒镬气', '米饭杀手'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '汤汁拌进五常大米里香到停不下来。' },
        { id: 'sf-2', shortName: '鱼香肉丝饭', name: '川味鱼香肉丝盖饭', subtitle: '酸甜微辣荔枝口 · 爽脆笋丝木耳 · 滑嫩里脊丝', prepTime: '8分钟', spice: '微辣', tags: ['经典零失误', '酸甜下饭'], scenarios: ['after-school', 'quick-lunch', 'budget-smart'], pairing: '加一个焦边荷包蛋铺在饭顶满分。' },
        { id: 'sf-3', shortName: '西红柿炒鸡蛋饭', name: '灵魂番茄炒蛋盖浇饭', subtitle: '大火滑炒蓬松云朵蛋 · 浓郁番茄汁裹满米粒', prepTime: '6分钟', spice: '不辣', tags: ['温柔治愈', '国民白月光'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '最简单也最永远不会出错的治愈盖饭。' },
        { id: 'sf-4', shortName: '干炒牛河', name: '猛火干炒牛河', subtitle: '酱色均匀油润不腻 · 嫩滑牛肉片 · 银芽韭黄焦香', prepTime: '7分钟', spice: '不辣', tags: ['极致镬气', '焦香滑爽'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout'], pairing: '佐一碟广式蒜蓉辣椒酱风味翻倍。' },
        { id: 'sf-5', shortName: '小炒黄牛肉饭', name: '小炒黄牛肉拌饭', subtitle: '鲜切黄牛肉大火锁汁 · 小米辣芹菜香菜猛火快炒', prepTime: '9分钟', spice: '中辣', tags: ['鲜辣暴击', '超带劲'], scenarios: ['after-school', 'quick-lunch', 'treat-yourself', 'weekend-hangout'], pairing: '整份浇头直接倒进大碗米饭拌匀开炫。' },
        { id: 'sf-6', shortName: '宫保鸡丁饭', name: '宫保鸡丁盖饭', subtitle: '去骨嫩滑鸡腿丁 · 香脆花生米 · 糊辣甜酸口', prepTime: '8分钟', spice: '微辣', tags: ['脆嫩交织', '经典必点'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'weekend-hangout'], pairing: '花生米脆、鸡丁嫩，每一勺都有惊喜。' },
        { id: 'sf-7', shortName: '荷包蛋炒肉饭', name: '农家一碗香盖饭', subtitle: '焦边煎蛋切块回锅 · 五花肉片与青红椒爆炒吸汁', prepTime: '8分钟', spice: '微辣', tags: ['煎蛋吸汁', '香迷糊了'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '吸满肉香酱汁的煎蛋块比肉还绝。' },
        { id: 'sf-8', shortName: '虾仁蛋炒饭', name: '黑松露虾仁蛋炒饭', subtitle: '粒粒分明金包银炒饭 · 爽脆大虾仁 · 浓郁菌香', prepTime: '9分钟', spice: '不辣', tags: ['粒粒分明', '香气高级'], scenarios: ['quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '配一碗紫菜蛋花汤或味增汤刚刚好。' }
      ]
    },
    {
      id: 'dumplings-buns',
      name: '饺子包点',
      shortName: '饺子馄饨',
      icon: '🥟',
      art: 'assets/art-wok.jpg',
      vibeTags: ['soft', 'warm', 'crispy', 'savory'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'budget-smart', 'light-healthy'],
      archetype: {
        code: 'WRAP · 内秀治愈家',
        title: '薄皮藏鲜的温柔观察者',
        quadrant: '手作麦香象限',
        tribeShare: '7.4%',
        tagline: '把丰盛鲜美妥帖包进方寸之间，咬开才知道内心有多丰盈。',
        mirror: '你有一颗细腻而独立的心，偏爱恰到好处的分寸感。一颗颗饱满多汁的水饺、生煎或抄手，既有手作的温度又轻巧无压，稳稳契合你此刻的节奏。',
        hiddenTrait: '隐藏特质：对“外脆里嫩”或“一口一个”的食物完全没有抵抗力，注重微小却确定的幸福。'
      },
      dishes: [
        { id: 'db-1', shortName: '生煎包', name: '脆底生煎包配牛肉粉丝汤', subtitle: '底部金黄酥脆芝麻香 · 咬开滚烫鲜肉汤汁', prepTime: '8分钟', spice: '不辣', tags: ['焦脆爆汁', '黄金搭档'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '先咬小口吸鲜汤，再蘸香醋吃脆底。' },
        { id: 'db-2', shortName: '红油抄手', name: '四川老麻红油抄手', subtitle: '薄滑云吞皮 · 饱满鲜猪肉馅 · 熟油海椒蒜水', prepTime: '7分钟', spice: '中辣', tags: ['皮滑肉嫩', '红油浓郁'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '顺手点一碗红糖冰粉解辣超绝。' },
        { id: 'db-3', shortName: '玉米鲜虾水饺', name: '清甜玉米鲜虾仁水饺', subtitle: '整粒水果玉米 · Q弹虾仁猪肉馅 · 清爽鲜甜', prepTime: '9分钟', spice: '不辣', tags: ['清甜爆粒', '温和落胃'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'rainy-day'], pairing: '蘸陈醋加少许辣椒油最提鲜。' },
        { id: 'db-4', shortName: '三鲜锅贴', name: '金黄冰花三鲜锅贴', subtitle: '酥脆冰花脆底 · 韭菜鸡蛋虾仁鲜馅 · 外酥里嫩', prepTime: '10分钟', spice: '不辣', tags: ['咔滋冰花', '焦香四溢'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一碗温热小米粥或冰豆浆超舒服。' },
        { id: 'db-5', shortName: '蟹粉小笼包', name: '江南蟹粉鲜肉小笼包', subtitle: '薄透韧皮 · 金黄蟹油鲜甜汤汁 · 姜丝香醋', prepTime: '10分钟', spice: '不辣', tags: ['鲜甜蟹油', '精致犒劳'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '搭配一碟姜丝镇江香醋提味解腻。' },
        { id: 'db-6', shortName: '鲜肉大馄饨', name: '紫菜虾皮荠菜大馄饨', subtitle: '清汤撒满紫菜虾皮蛋丝 · 荠菜鲜肉大元宝馄饨', prepTime: '7分钟', spice: '不辣', tags: ['清鲜暖胃', '夜宵白月光'], scenarios: ['after-school', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '撒一撮白胡椒粉，喝完胃里暖洋洋。' }
      ]
    },
    {
      id: 'light-bowls',
      name: '轻食三明治',
      shortName: '轻食简餐',
      icon: '🥑',
      art: 'assets/art-fresh.jpg',
      vibeTags: ['fresh', 'light', 'crispy'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'],
      archetype: {
        code: 'PURE · 清醒森系派',
        title: '轻盈自律的审美控场者',
        quadrant: '清风绿洲象限',
        tribeShare: '6.1%',
        tagline: '你要的是吃得满足后的神清气爽，而不是昏昏欲睡的沉重感。',
        mirror: '你享受掌控自己身体与状态的清爽感，审美干净利落。色彩明亮的优质蛋白、烘烤谷物与脆嫩蔬果，能让你在享受美味的同时保持全天轻盈高能。',
        hiddenTrait: '隐藏特质：哪怕点最健康的轻食，你也一定会挑酱汁调配最灵魂、口感最丰富的那一款。'
      },
      dishes: [
        { id: 'lb-1', shortName: '三文鱼波奇饭', name: '夏威夷三文鱼牛油果波奇饭', subtitle: '厚切鲜甜三文鱼丁 · 绵密牛油果毛豆 · 寿司醋糙米', prepTime: '6分钟', spice: '不辣', tags: ['高颜值清爽', '吃完不困'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '选日式焙煎芝麻酱拌匀超香。' },
        { id: 'lb-2', shortName: '牛肉帕尼尼', name: '黑椒牛肉芝士热压帕尼尼', subtitle: '外皮热压焦脆条纹 · 拉丝芝士与多汁安格斯牛肉', prepTime: '7分钟', spice: '不辣', tags: ['趁热拉丝', '外脆里嫩'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '配一杯冰美式或鲜榨橙汁干脆利落。' },
        { id: 'lb-3', shortName: '香煎鸡腿排沙拉', name: '迷迭香煎鸡腿排温沙拉碗', subtitle: '烤南瓜口蘑羽衣甘蓝温热打底 · 多汁鸡腿排', prepTime: '8分钟', spice: '不辣', tags: ['温热轻食', '高蛋白不柴'], scenarios: ['quick-lunch', 'light-healthy', 'after-school'], pairing: '温热烤蔬菜对中国胃格外友好。' },
        { id: 'lb-4', shortName: '牛肉滑蛋贝果', name: '烟熏牛肉滑蛋全麦贝果', subtitle: '韧劲烘烤全麦贝果 · 黑胡椒奶酪 · 嫩滑炒蛋牛肉', prepTime: '6分钟', spice: '不辣', tags: ['扎实耐饿', '干净利落'], scenarios: ['after-school', 'quick-lunch', 'light-healthy'], pairing: '对半切开方便拿取，口感韧香十足。' },
        { id: 'lb-5', shortName: '墨西哥鸡肉卷', name: '炙烤鸡肉牛油果卷饼', subtitle: '微焦饼皮紧裹烤鸡肉、番茄莎莎酱与黑豆玉米', prepTime: '7分钟', spice: '微辣', tags: ['酸爽莎莎酱', '层次丰富'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '加几片墨西哥辣椒圈酸辣提神。' }
      ]
    },
    {
      id: 'global-solo',
      name: '异国风味',
      shortName: '日韩东南亚',
      icon: '🌏',
      art: 'assets/art-fresh.jpg',
      vibeTags: ['fresh', 'zesty', 'broth', 'savory'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'light-healthy'],
      archetype: {
        code: 'ROAM · 自由漫游家',
        title: '好奇心满格的风味探索者',
        quadrant: '远方海岸象限',
        tribeShare: '7.9%',
        tagline: '当日常略显重复，你的灵魂总想借一碗异域香气短暂出逃十分钟。',
        mirror: '你拥有开放而有趣的灵魂，喜欢新鲜感与独特的香气层次——无论是青柠九层塔的清冽，还是豚骨浓汤的醇厚，都能瞬间点亮你今天的灵感天线。',
        hiddenTrait: '隐藏特质：哪怕身处最熟悉的街区，你也总能精准挖到那家最有氛围感的宝藏小店。'
      },
      dishes: [
        { id: 'gs-1', shortName: '越南牛肉河粉', name: '越南火车头生熟牛肉河粉', subtitle: '清甜牛骨高汤 · 现烫生牛肉片牛丸 · 青柠九层塔', prepTime: '8分钟', spice: '微辣可选', tags: ['清冽鲜甜', '清爽无负担'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout'], pairing: '挤入青柠汁瞬间唤醒整碗鲜汤。' },
        { id: 'gs-2', shortName: '豚骨拉面', name: '博多黑蒜油豚骨拉面', subtitle: '乳白猪骨浓汤 · 炙烤叉烧与溏心蛋 · 焦香黑蒜油', prepTime: '9分钟', spice: '不辣', tags: ['浓郁豚骨', '深夜治愈'], scenarios: ['after-school', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '加一份木耳丝与溏心蛋口感绝佳。' },
        { id: 'gs-3', shortName: '泰式打抛饭', name: '泰式打抛猪肉流心蛋饭', subtitle: '罗勒辣椒猛火炒肉碎 · 脆边流心炸蛋 · 茉莉香米', prepTime: '8分钟', spice: '中辣', tags: ['异域奇香', '极速炫光'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '配一杯泰式手标柠檬茶或奶绿。' },
        { id: 'gs-4', shortName: '海南鸡饭', name: '新加坡文东记风味海南鸡饭', subtitle: '滑嫩去骨白切鸡 · 鸡油斑斓香米饭 · 灵魂三色蘸酱', prepTime: '6分钟', spice: '微辣可选', tags: ['鸡油香饭', '皮滑肉嫩'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '黑甜酱油淋在鸡油米饭上香迷糊了。' },
        { id: 'gs-5', shortName: '石锅拌饭', name: '韩式肥牛石锅拌饭', subtitle: '五色时蔬肥牛丝 · 戳破太阳蛋拌甜辣酱 · 焦脆锅巴', prepTime: '10分钟', spice: '微辣', tags: ['脆香锅巴', '拌匀解压'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '拌匀后贴石锅壁压十秒锅巴更脆。' },
        { id: 'gs-6', shortName: '冬阴功汤面', name: '泰式冬阴功海鲜妈妈面', subtitle: '香茅柠檬叶酸辣椰奶汤 · 大虾鱿鱼 · 劲道妈妈面', prepTime: '10分钟', spice: '中辣', tags: ['酸辣浓郁', '一秒开胃'], scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '没胃口时喝一口酸辣鲜汤立刻回魂。' },
        { id: 'gs-7', shortName: '鳗鱼饭', name: '日式炭烤蒲烧鳗鱼饭', subtitle: '厚身肥美烤鳗鱼 · 软糯越光米淋蒲烧汁 · 海苔丝', prepTime: '12分钟', spice: '不辣', tags: ['元气犒劳', '脂香丰腴'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '留一点山椒粉撒在鳗鱼上解腻提香。' }
      ]
    },
    {
      id: 'street-snacks',
      name: '街头小吃碗',
      shortName: '小吃麻辣烫',
      icon: '🍢',
      art: 'assets/art-wok.jpg',
      vibeTags: ['street', 'zesty', 'crispy', 'warm'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'late-night', 'budget-smart', 'weekend-hangout', 'quick-lunch'],
      archetype: {
        code: 'SPARK · 快乐本能派',
        title: '野生烟火气的自由捕手',
        quadrant: '霓虹夜市象限',
        tribeShare: '8.9%',
        tagline: '不被正餐规矩束缚，想吃这一口再配那一口才是最高级的快乐自由。',
        mirror: '你身上保留着最珍贵的松弛与真实感，懂得在平凡小事里制造高光快乐。浓醇麻酱、酥脆肉夹馍或是滋滋作响的街头风味，最懂你此刻不装、不端着的自在灵魂。',
        hiddenTrait: '隐藏特质：比起昂贵的摆盘，充满人间烟火气的小摊香气更能让你一秒嘴角上扬。'
      },
      dishes: [
        { id: 'ss-1', shortName: '麻辣烫', name: '老式浓醇麻酱麻辣烫', subtitle: '二八麻酱裹满牛筋面、响铃卷、蟹柳、午餐肉与时蔬', prepTime: '9分钟', spice: '微辣', tags: ['麻酱浓郁', '自由选菜'], scenarios: ['after-school', 'late-night', 'budget-smart', 'rainy-day'], pairing: '多麻酱+蒜水+半勺陈醋是灵魂配方。' },
        { id: 'ss-2', shortName: '肉夹馍凉皮', name: '麻酱酿皮配腊汁肉夹馍', subtitle: '红油麻酱面筋凉皮 · 酥得掉渣的白吉馍剁卤肉', prepTime: '5分钟', spice: '微辣', tags: ['酥脆+爽滑', '平价封神'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '再开一罐冰镇橙味汽水爽快拉满。' },
        { id: 'ss-3', shortName: '烤冷面', name: '豪华全家福东北烤冷面', subtitle: '酸甜微辣刷酱 · 鸡蛋烤肠金针菇芝士片洋葱香菜', prepTime: '6分钟', spice: '微辣', tags: ['酸甜糯韧', '解馋神器'], scenarios: ['after-school', 'late-night', 'budget-smart'], pairing: '配一杯冰镇手打柠檬茶解腻一流。' },
        { id: 'ss-4', shortName: '钵钵鸡', name: '乐山红油藤椒钵钵鸡配鸡汤饭', subtitle: '红油芝麻冷串入味 · 无骨鸡爪郡肝贡菜藕片', prepTime: '5分钟', spice: '中辣', tags: ['清爽红油', '越吃越香'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout'], pairing: '配一碗热乎的芽菜鸡汤饭刚好中和。' },
        { id: 'ss-5', shortName: '盐酥鸡卤肉面', name: '台湾盐酥鸡拼甘梅地瓜套餐', subtitle: '九层塔现炸无骨盐酥鸡 · 甘梅红薯条配小碗拌面', prepTime: '9分钟', spice: '微辣可选', tags: ['酥脆快乐', '放学奖励'], scenarios: ['after-school', 'late-night', 'weekend-hangout'], pairing: '趁刚出锅热乎乎连同炸九层塔一起吃。' },
        { id: 'ss-6', shortName: '关东煮', name: '昆布高汤关东煮拼烤饭团', subtitle: '清甜昆布汤 · 爆汁福袋、白萝卜、魔芋丝与墨鱼丸', prepTime: '4分钟', spice: '不辣', tags: ['清甜暖手', '轻盈夜宵'], scenarios: ['after-school', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '吸饱高汤的白萝卜蘸一点甜辣酱绝了。' }
      ]
    },
    {
      id: 'congee-soups',
      name: '暖心粥汤',
      shortName: '砂锅粥炖汤',
      icon: '🥣',
      art: 'assets/art-claypot.jpg',
      vibeTags: ['soft', 'warm', 'broth', 'light'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['rainy-day', 'late-night', 'light-healthy', 'after-school', 'quick-lunch'],
      archetype: {
        code: 'CALM · 温润疗愈师',
        title: '月光般柔和的内在平衡者',
        quadrant: '静谧暖云象限',
        tribeShare: '5.3%',
        tagline: '在喧嚣快节奏的世界里，懂得用一碗绵密温热善待自己的肠胃。',
        mirror: '你此刻不需要嘈杂的重油重辣，你的身心正在发出温柔信号：慢下来，喝一口米香交融的热粥或清亮炖汤，让疲惫像蒸汽一样静静散开。',
        hiddenTrait: '隐藏特质：懂得顺应身体直觉做减法的人，往往恢复元气的速度比谁都快。'
      },
      dishes: [
        { id: 'cs-1', shortName: '皮蛋瘦肉粥', name: '广式皮蛋瘦肉粥配脆油条', subtitle: '绵密如绸瑶柱米粥 · 滑嫩瘦肉丝与皮蛋 · 脆油条', prepTime: '7分钟', spice: '不辣', tags: ['绵滑落胃', '温和治愈'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '油条浸入热粥半秒，半软半脆最好吃。' },
        { id: 'cs-2', shortName: '海鲜砂锅粥', name: '潮汕鲜虾干贝砂锅粥', subtitle: '米粒吸满海鲜鲜甜 · 开背鲜虾瑶柱丝 · 冬菜芹菜粒', prepTime: '13分钟', spice: '不辣', tags: ['鲜甜海味', '热乎滚烫'], scenarios: ['late-night', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '少许冬菜与白胡椒把海鲜甜味吊到极致。' },
        { id: 'cs-3', shortName: '排骨炖汤饭', name: '茶树菇排骨炖盅配腊味饭', subtitle: '隔水慢炖清亮原汤 · 软烂排骨 · 荷叶香蒸米饭', prepTime: '6分钟', spice: '不辣', tags: ['滋补元气', '少油干净'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'after-school'], pairing: '先喝半盅清甜炖汤再吃饭超顺畅。' },
        { id: 'cs-4', shortName: '花胶鸡汤饭', name: '金汤花胶鸡汤泡饭', subtitle: '浓醇金黄鸡高汤 · 嫩滑鸡腿肉 · 黄金脆米撒顶', prepTime: '9分钟', spice: '不辣', tags: ['黄金浓汤', '脆米口感'], scenarios: ['rainy-day', 'late-night', 'treat-yourself', 'light-healthy'], pairing: '吃前再倒入脆米，保留咔滋酥脆层次。' }
      ]
    },

    // =====================================================
    // 多人欢聚核心 6 大品类（minDiners: 2+）
    // =====================================================
    {
      id: 'hotpot-feast',
      name: '沸腾火锅局',
      shortName: '火锅',
      icon: '🫕',
      art: 'assets/art-feast.jpg',
      vibeTags: ['feast', 'warm', 'broth', 'zesty'],
      minDiners: 2,
      maxDiners: 12,
      scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself', 'light-healthy'],
      archetype: {
        code: 'BOND · 热力凝聚者',
        title: '沸腾桌边的气氛发光体',
        quadrant: '引力欢聚星团',
        tribeShare: '9.8%',
        tagline: '翻滚的热汤是最好的破冰船，把每个人的口味都温柔收纳在一口锅里。',
        mirror: '你们这桌人最看重自在热络的连接感！不用拘谨等菜，边涮边聊、各自调一碗专属蘸料，热气升腾间所有压力都会烟消云散。',
        hiddenTrait: '隐藏特质：火锅局里总有一个人默默帮大家下虾滑和记秒数——今天记得夸夸TA！'
      },
      dishes: [
        { id: 'hp-1', shortName: '番茄鸳鸯火锅', name: '川渝牛油红汤 & 番茄鸳鸯火锅', subtitle: '醇香牛油麻辣锅 + 酸甜番茄锅 · 毛肚肥牛虾滑全齐', prepTime: '10分钟', spice: '辣度自由', tags: ['众口皆调', '聚餐之神'], scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '先盛一碗番茄汤加牛肉粒芹菜粒开胃。' },
        { id: 'hp-2', shortName: '潮汕牛肉火锅', name: '潮汕明档鲜切黄牛肉火锅', subtitle: '牛骨清汤底 · 吊龙匙柄五花趾8秒即熟 · 沙茶酱', prepTime: '8分钟', spice: '不辣', tags: ['极致鲜嫩', '健康吃肉'], scenarios: ['after-school', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '沙茶酱+炸蒜酥+芹菜末是灵魂蘸水。' },
        { id: 'hp-3', shortName: '椰子鸡火锅', name: '海南原只椰子水文昌鸡火锅', subtitle: '现砍青椰清甜锅底 · 脆嫩文昌鸡 · 沙姜青柠蘸料', prepTime: '10分钟', spice: '微辣蘸水', tags: ['清甜仙女锅', '清爽不留味'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '开锅先连喝两碗清甜椰子鸡汤！' },
        { id: 'hp-4', shortName: '贵州酸汤火锅', name: '贵州红酸汤肥牛鱼火锅', subtitle: '发酵毛辣果红酸汤 · 嫩鱼片与肥牛 · 木姜子奇香', prepTime: '12分钟', spice: '中辣', tags: ['木姜子清香', '越煮越开胃'], scenarios: ['rainy-day', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '蘸水滴两滴木姜子油瞬间打开新世界。' },
        { id: 'hp-5', shortName: '老北京铜锅涮肉', name: '炭火铜锅手切鲜羊肉火锅', subtitle: '清汤炭火铜锅 · 手切鲜羊肉 · 二八麻酱配芝麻烧饼', prepTime: '8分钟', spice: '不辣', tags: ['醇厚麻酱', '配糖蒜烧饼'], scenarios: ['rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '配刚出炉的麻酱烧饼和脆糖蒜绝了。' },
        { id: 'hp-6', shortName: '寿喜烧', name: '关西风和牛寿喜烧锅', subtitle: '黄油煎香大片雪花和牛 · 甜醇寿喜汁 · 无菌蛋液', prepTime: '10分钟', spice: '不辣', tags: ['奶香嫩滑', '治愈甜咸'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself'], pairing: '滚烫和牛裹满顺滑蛋液入口即化。' }
      ]
    },
    {
      id: 'shared-wok-table',
      name: '江湖热炒菜',
      shortName: '中式炒菜',
      icon: '🥢',
      art: 'assets/art-feast.jpg',
      vibeTags: ['feast', 'wok', 'savory', 'rice'],
      minDiners: 2,
      maxDiners: 12,
      scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night', 'budget-smart'],
      archetype: {
        code: 'HARMONY · 圆桌平衡家',
        title: '懂搭配的人间烟火主理人',
        quadrant: '丰盛圆桌星团',
        tribeShare: '8.7%',
        tagline: '有荤有素有热汤，酸甜咸辣交错摆满桌中央，才叫真正的好好吃饭。',
        mirror: '你们兼顾热闹与舒适，既想尝到刚出锅的猛火硬菜，又想要清爽时蔬与靓汤收尾。中式分享菜的丰富层次，能让桌上每个人都找到最爱的那一筷子。',
        hiddenTrait: '隐藏特质：这桌人点菜极具默契，总能精准凑出“下饭神菜+解腻蔬菜+甜品汤羹”的满分阵容。'
      },
      dishes: [
        { id: 'sw-1', shortName: '家常菜馆', name: '糖醋小排 + 麻婆豆腐 + 蒜蓉时蔬组合', subtitle: '酸甜排骨开胃、麻辣豆腐拌饭、清脆绿叶菜解腻', prepTime: '15分钟', spice: '微辣', tags: ['口味黄金三角', '老少咸宜'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '人多再加一例番茄蛋汤与玉米烙。' },
        { id: 'sw-2', shortName: '湘菜馆', name: '小炒黄牛肉 + 剁椒鱼头 + 手撕包菜', subtitle: '猛火湘菜鲜辣过瘾，鱼头汤汁还能拌一份清水面', prepTime: '16分钟', spice: '中辣', tags: ['下饭狂魔', '热辣畅快'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '配一扎冰镇酸梅汤或大瓶豆奶最爽。' },
        { id: 'sw-3', shortName: '粤菜茶餐厅', name: '脆皮烧鹅拼叉烧 + 啫啫芥兰 + 老火靓汤', subtitle: '流油烧鹅配酸梅酱，清甜玉米排骨汤润燥养人', prepTime: '14分钟', spice: '不辣', tags: ['不辣星人福音', '质感聚餐'], scenarios: ['quick-lunch', 'weekend-hangout', 'treat-yourself', 'light-healthy'], pairing: '清润鲜美不重油，吃完肠胃超舒服。' },
        { id: 'sw-4', shortName: '川菜馆', name: '沸腾水煮鱼 + 干煸四季豆 + 红糖糍粑', subtitle: '热油泼香滑嫩鱼片，外酥内糯红糖糍粑完美收尾', prepTime: '18分钟', spice: '中辣', tags: ['麻辣鲜香', '甜咸搭配'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '一口麻辣鱼片一口红糖糍粑快乐翻倍。' },
        { id: 'sw-5', shortName: '江浙本帮菜', name: '外婆红烧肉 + 清炒虾仁 + 腌笃鲜', subtitle: '肥而不腻浓油赤酱红烧肉 · 弹牙河虾仁 · 鲜笋汤', prepTime: '16分钟', spice: '不辣', tags: ['温婉鲜甜', '精致聚会'], scenarios: ['weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '红烧肉汤汁拌白米饭是全场MVP。' }
      ]
    },
    {
      id: 'dry-pot-trays',
      name: '干锅烤鱼焖锅',
      shortName: '香锅烤鱼',
      icon: '🌶️',
      art: 'assets/art-claypot.jpg',
      vibeTags: ['feast', 'zesty', 'wok', 'warm'],
      minDiners: 2,
      maxDiners: 8,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: 'SIZZLE · 浓烈痛快派',
        title: '一锅尽兴的感官共鸣者',
        quadrant: '炙热欢聚星团',
        tribeShare: '7.6%',
        tagline: '省去一道道点菜的纠结，所有人最爱的配菜在同一口锅里越炖越入味！',
        mirror: '你们喜欢简单直接、热气腾腾的快乐！把藕片、宽粉、年糕与鲜嫩主料一盘端上桌咕嘟冒泡，省心、够味、极具视觉冲击力。',
        hiddenTrait: '隐藏特质：吃到后半程吸饱浓汁的土豆片、腐竹和方便面，往往比肉还要抢手！'
      },
      dishes: [
        { id: 'dp-1', shortName: '麻辣香锅', name: '自选大盆麻辣香锅', subtitle: '藕片土豆午餐肉肥牛方便面一锅干炒 · 干香麻辣', prepTime: '14分钟', spice: '辣度可选', tags: ['放学聚餐王', '万物皆可炒'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '每人挑两样最爱食材，必加方便面！' },
        { id: 'dp-2', shortName: '烤鱼', name: '炭火焦香烤清江鱼（蒜香/青花椒）', subtitle: '焦脆鱼皮无小刺 · 魔芋结腐竹宽粉在鱼汤里咕嘟入味', prepTime: '18分钟', spice: '蒜香/微辣', tags: ['无小刺大口吃', '聚会硬菜'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '蒜香味连不吃辣的朋友也会狂炫。' },
        { id: 'dp-3', shortName: '肉蟹煲', name: '鸡爪明虾年糕肉蟹煲', subtitle: '一抿脱骨酥烂鸡爪 · 鲜甜大虾肉蟹 · 软糯年糕玉米', prepTime: '16分钟', spice: '微辣', tags: ['鸡爪一抿化', '酱香浓郁'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'budget-smart'], pairing: '浓稠汤汁浇在热米饭上直接封神。' },
        { id: 'dp-4', shortName: '紫苏牛蛙锅', name: '紫苏牛蛙平锅 / 三汁焖锅', subtitle: '外焦里嫩蛙腿肉配紫苏奇香，或甜咸浓郁鸡翅虾焖锅', prepTime: '16分钟', spice: '微辣', tags: ['香气霸道', '嫩滑Q弹'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '最后加汤下乌冬面完美收官。' }
      ]
    },
    {
      id: 'bbq-grill-party',
      name: '烧烤与烤肉',
      shortName: '烤肉烧烤',
      icon: '🔥',
      art: 'assets/art-wok.jpg',
      vibeTags: ['feast', 'crispy', 'wok', 'street'],
      minDiners: 2,
      maxDiners: 12,
      scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'],
      archetype: {
        code: 'SPARKLE · 夜行狂欢家',
        title: '炭火微光里的自由灵魂',
        quadrant: '星火欢聚星团',
        tribeShare: '7.1%',
        tagline: '油脂滴落炭火的滋滋声，是把普通夜晚变成庆典的最短路径。',
        mirror: '你们需要一场彻底放松的感官释放！看着五花肉烤得焦黄卷曲裹进生菜，或是拿着签子畅快撸串，紧绷的神经会在谈笑间彻底松绑。',
        hiddenTrait: '隐藏特质：烤盘前永远充满默契分工——有人专职翻面剪肉，有人专职包生菜投喂！'
      },
      dishes: [
        { id: 'bq-1', shortName: '韩式烤肉', name: '韩式厚切五花肉 & 雪花牛肉烤肉局', subtitle: '焦香五花肉配烤泡菜蒜片 · 脆生菜叶一口包满', prepTime: '8分钟', spice: '微辣', tags: ['生菜包肉', '小菜无限续'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '配拉丝芝士玉米和冰镇果味汽水。' },
        { id: 'bq-2', shortName: '烧烤撸串', name: '炭火羊肉串 + 蒜蓉烤茄子 + 烤吐司', subtitle: '孜然现烤鲜肉串 · 蒜香粉丝整茄 · 酥甜黄油面包片', prepTime: '14分钟', spice: '微辣', tags: ['深夜撸串', '烟火快乐'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '加点烤五花肉金针菇与软糯烤年糕。' },
        { id: 'bq-3', shortName: '日式烧肉', name: '日式炭火厚切牛舌和牛拼盘', subtitle: '脆弹厚切牛舌与横膈膜 · 鲜柠檬汁 · 葱盐温泉蛋饭', prepTime: '8分钟', spice: '不辣', tags: ['品质肉香', '犒劳天花板'], scenarios: ['weekend-hangout', 'treat-yourself', 'late-night'], pairing: '厚切牛舌挤鲜柠檬汁清爽脆弹。' }
      ]
    },
    {
      id: 'dim-sum-social',
      name: '茶点与早茶局',
      shortName: '广式点心',
      icon: '🫖',
      art: 'assets/art-feast.jpg',
      vibeTags: ['feast', 'soft', 'light', 'savory'],
      minDiners: 2,
      maxDiners: 10,
      scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'light-healthy'],
      archetype: {
        code: 'DAINTY · 精致贪心派',
        title: '每样都想尝一口的生活鉴赏家',
        quadrant: '茗香雅聚星团',
        tribeShare: '5.5%',
        tagline: '小份精致、花样繁多，一桌竹笼满足“什么都想尝两口”的快乐特权。',
        mirror: '你们偏爱从容优雅、不紧不慢的相聚节奏。晶莹虾饺、酥脆红米肠与爆浆流沙包轮番登场，咸甜兼备又不撑肚，聊天氛围感天然满分。',
        hiddenTrait: '隐藏特质：对“外皮酥脆内里Q弹”的点心毫无抵抗力，往往吃到最后还会加单一份甜品！'
      },
      dishes: [
        { id: 'ds-1', shortName: '广式早茶点心', name: '虾饺皇 + 金沙红米肠 + 豉汁凤爪 + 流沙包', subtitle: '酥脆网皮鲜虾红米肠、软糯虎皮凤爪、咸甜流沙包', prepTime: '12分钟', spice: '不辣', tags: ['样样都吃到', '松弛聊天局'], scenarios: ['quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '泡一壶菊花普洱解腻清口超惬意。' },
        { id: 'ds-2', shortName: '小笼包鸭血粉丝', name: '鲜肉小笼 + 脆底生煎 + 鸭血粉丝汤点心局', subtitle: '江南精致包点配鲜汤，再加桂花酒酿小圆子收尾', prepTime: '10分钟', spice: '不辣', tags: ['清爽不油腻', '高性价比'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'rainy-day', 'budget-smart'], pairing: '甜咸有汤有主食，轻快又满足。' }
      ]
    },
    {
      id: 'western-global-share',
      name: '西餐披萨与泰菜',
      shortName: '披萨泰餐',
      icon: '🍕',
      art: 'assets/art-fresh.jpg',
      vibeTags: ['feast', 'fresh', 'crispy', 'zesty'],
      minDiners: 2,
      maxDiners: 10,
      scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night'],
      archetype: {
        code: 'VIBE · 假日松弛派',
        title: '自带度假滤镜的快乐策划师',
        quadrant: '阳光海岸星团',
        tribeShare: '5.9%',
        tagline: '把普通的一餐吃出周末小度假的松弛仪式感，分食之间全是笑声。',
        mirror: '你们渴望跳出日常沉闷，给今天加一点轻快明亮的色彩！拉丝手工披萨或是酸甜椰香的泰式分享餐，随手一拍好看又开胃。',
        hiddenTrait: '隐藏特质：只要桌上有刚出炉的拉丝披萨或薯条烤翅，再内向的朋友也会瞬间打开话匣子。'
      },
      dishes: [
        { id: 'wg-1', shortName: '双拼披萨烤翅', name: '手工窑烤双拼披萨 + 烤鸡翅 + 肉酱意面', subtitle: '薄底拉丝双拼披萨 · 蜂蜜芥末爆汁烤翅 · 凯撒沙拉', prepTime: '15分钟', spice: '不辣', tags: ['拉丝芝士', '分食超方便'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '一人一角热乎披萨，轻松无拘束。' },
        { id: 'wg-2', shortName: '泰式料理', name: '泰式咖喱蟹/虾 + 冬阴功汤 + 炭烤猪颈肉', subtitle: '椰香黄咖喱拌香米饭 · 脆爽猪颈肉 · 芒果糯米饭收尾', prepTime: '16分钟', spice: '微辣', tags: ['度假氛围', '开胃酸甜辣'], scenarios: ['weekend-hangout', 'treat-yourself', 'after-school'], pairing: '黄咖喱汁淋在泰国香米饭上绝配。' },
        { id: 'wg-3', shortName: '手作汉堡薯条', name: '美式和牛汉堡 + 黑松露薯条分享局', subtitle: '爆汁厚肉饼汉堡 · 现炸松露帕玛森粗薯条与奶昔', prepTime: '11分钟', spice: '不辣', tags: ['大口飙汁', '放学解压'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '热薯条蘸香草奶昔试试隐藏吃法！' }
      ]
    }
  ]
};
