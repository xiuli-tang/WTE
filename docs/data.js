// 「今天吃什么」数据集 v6 —— 自然生活化文案，去AI腔调
// 支持：标准菜名 / 外卖搜索短词切换、轻量天气心情参考、接地气的饮食性格画像

window.WHAT_TO_EAT_DATA = {
  scenarios: [
    { id: 'after-school', label: '放学后', tagline: '刚下课肚子正饿，想吃口热乎管饱还不折腾的' },
    { id: 'quick-lunch', label: '赶时间午餐', tagline: '出餐快、吃完清爽，下午还不犯困' },
    { id: 'late-night', label: '夜宵时刻', tagline: '忙到挺晚，想吃点熨帖落胃的犒劳一下' },
    { id: 'rainy-day', label: '下雨天', tagline: '外面湿漉漉的，面前最好有碗冒热气的汤锅' },
    { id: 'light-healthy', label: '吃得清爽点', tagline: '今天不想太油腻，干净舒服刚刚好' },
    { id: 'weekend-hangout', label: '周末慢慢吃', tagline: '不赶时间，可以找家小店坐下来慢慢吃' },
    { id: 'treat-yourself', label: '吃顿好的', tagline: '今天挺辛苦，点份平时舍不得加满料的招牌' },
    { id: 'budget-smart', label: '省钱吃饱', tagline: '花小钱吃踏实，街头巷尾最实在的那一口' }
  ],

  dinerPresets: [
    { count: 1, label: '1 个人', sublabel: '一人食 · 先定方向再选菜' },
    { count: 2, label: '2 个人', sublabel: '两个人搭伙吃' },
    { count: 4, label: '3–4 人', sublabel: '三五好友小聚' },
    { count: 6, label: '5 人以上', sublabel: '一桌人热闹聚餐' }
  ],

  // 轻量可选状态（自然口语，无浮夸概念词）
  vibeDimensions: {
    temperature: {
      label: '体感',
      options: [
        { id: 'cold', icon: '🧣', shortLabel: '有点冷', boostTags: ['warm', 'broth', 'claypot'], note: '天有点冷，身体本能想找口滚烫的暖一暖' },
        { id: 'cool', icon: '🍃', shortLabel: '微凉', boostTags: ['warm', 'savory', 'rice'], note: '微凉的温度，吃点温热浓香的最舒服' },
        { id: 'warm', icon: '☀️', shortLabel: '不冷不热', boostTags: ['savory', 'fresh', 'noodle'], note: '温度刚好，干拌、现炒或者汤面都吃得下' },
        { id: 'hot', icon: '🧊', shortLabel: '有点闷热', boostTags: ['fresh', 'zesty', 'light'], note: '有点闷热的时候，酸爽开胃或清爽不腻的最提神' }
      ]
    },
    weather: {
      label: '天气',
      options: [
        { id: 'sunny', icon: '🌤️', shortLabel: '大晴天', boostTags: ['fresh', 'crispy', 'savory'], note: '晴天心情敞亮，适合香气明快、有滋有味的一餐' },
        { id: 'cloudy', icon: '☁️', shortLabel: '阴天', boostTags: ['rice', 'savory', 'noodle'], note: '阴天安安静静的，适合老老实实吃顿扎实的碳水' },
        { id: 'rainy', icon: '🌧️', shortLabel: '下雨', boostTags: ['broth', 'claypot', 'warm'], note: '听着雨声喝口热汤，潮湿感一下子就散了' },
        { id: 'breezy', icon: '🍃', shortLabel: '起风了', boostTags: ['wok', 'noodle', 'street'], note: '吹过晚风的傍晚，最容易被路边小店飘来的香味勾走' }
      ]
    },
    mood: {
      label: '状态',
      options: [
        { id: 'recharge', icon: '🔋', shortLabel: '累了回血', boostTags: ['rice', 'warm', 'savory'], note: '脑子已经转不动了，现在只想大口吃饭把电量补回来' },
        { id: 'craving', icon: '🌶️', shortLabel: '嘴馋想炫', boostTags: ['zesty', 'wok', 'street'], note: '清淡的今天满足不了你，得来点够味带劲的' },
        { id: 'gentle', icon: '🥣', shortLabel: '想吃温和点', boostTags: ['broth', 'warm', 'soft'], note: '今天肠胃想被温柔对待，顺滑暖胃的比大鱼大肉更合适' },
        { id: 'chill', icon: '🫧', shortLabel: '随便都行', boostTags: ['noodle', 'fresh', 'light'], note: '不想纠结，利落好吃、不踩雷就是最高标准' },
        { id: 'celebrate', icon: '🍖', shortLabel: '犒劳自己', boostTags: ['claypot', 'feast', 'savory'], note: '认真忙完这一阵，今天这顿值得点个豪华版' }
      ]
    }
  },

  categories: [
    // =====================================================
    // 一人食 10 大方向
    // =====================================================
    {
      id: 'rice-noodles',
      name: '米粉米线',
      shortName: '米粉米线',
      art: 'assets/art-noodles.jpg',
      vibeTags: ['broth', 'zesty', 'warm', 'noodle'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'budget-smart', 'light-healthy'],
      archetype: {
        code: '汤粉派',
        title: '热汤嗦粉回血型',
        tribeShare: '8.6%',
        tagline: '再乱的一天，低头嗦口爽滑米粉、喝两口热汤也就顺过来了。',
        mirror: '你平时挺能扛事，不太爱把累挂在嘴边，但到了饭点味蕾很诚实——不想嚼太费劲的干硬食物，一碗酸香或鲜醇的汤粉滑进胃里，紧绷感立马松下来一半。',
        hiddenTrait: '小习惯：不管粉剩多少，第一口和最后一口往往都要喝汤；遇到能免费续粉的小店会默默记在心里。'
      },
      dishes: [
        { id: 'rn-1', shortName: '番茄肥牛米线', name: '浓汤番茄肥牛米线', subtitle: '鲜熬番茄红汤，肥牛卷吸满酸甜汤汁', prepTime: '8分钟', spice: '不辣', tags: ['酸甜开胃', '汤好喝'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '加一份响铃卷泡进番茄汤里，3秒捞起来最好吃。' },
        { id: 'rn-2', shortName: '牛肉米粉', name: '原汤大片牛肉米粉', subtitle: '牛骨清亮原汤，牛腱肉切片配香菜青蒜', prepTime: '8分钟', spice: '微辣可选', tags: ['原汤鲜醇', '扎实肉片'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '放一勺糊辣椒面和酸豆角最提味。' },
        { id: 'rn-3', shortName: '螺蛳粉', name: '柳州炸蛋螺蛳粉', subtitle: '酸笋螺蛳汤底，配吸满红汤的虎皮炸蛋', prepTime: '10分钟', spice: '中辣', tags: ['必加炸蛋', '酸辣过瘾'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '炸蛋浸透汤汁咬下去那口是灵魂，顺手备瓶冰豆奶。' },
        { id: 'rn-4', shortName: '过桥米线', name: '云南菌香过桥米线', subtitle: '滚烫鸡汤现烫肉片、鹌鹑蛋与时令菌蔬', prepTime: '11分钟', spice: '不辣', tags: ['鸡汤鲜甜', '配料丰富'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself', 'weekend-hangout'], pairing: '趁汤最烫的时候先把生肉片和鹌鹑蛋滑进去。' },
        { id: 'rn-5', shortName: '酸菜鱼米线', name: '金汤酸菜鱼片米线', subtitle: '无刺黑鱼片配老坛酸菜金汤，豆芽垫底', prepTime: '10分钟', spice: '微辣', tags: ['嫩滑无刺', '酸爽金汤'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself', 'light-healthy'], pairing: '加份金针菇或者腐竹，吸满金汤很绝。' },
        { id: 'rn-6', shortName: '花溪牛肉粉', name: '贵州花溪牛肉粉', subtitle: '花椒清香牛骨汤，卤牛肉丁配泡莲花白', prepTime: '8分钟', spice: '微辣', tags: ['清爽鲜麻', '百吃不腻'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '脆生生的泡酸萝卜丁一定要多加一勺。' },
        { id: 'rn-7', shortName: '桂林米粉', name: '桂林脆皮锅烧卤菜粉', subtitle: '浓香卤水干拌，配酥脆锅烧肉、酸笋与花生米', prepTime: '6分钟', spice: '微辣', tags: ['浓香干拌', '脆皮锅烧'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '先干拌吃，剩最后几口倒点骨头清汤进去一起喝。' },
        { id: 'rn-8', shortName: '花甲粉', name: '锡纸蒜蓉花甲米线', subtitle: '肥美花甲配蒜蓉粉丝金针菇同煮，鲜甜微辣', prepTime: '11分钟', spice: '微辣', tags: ['蒜香海鲜', '热乎烫嘴'], scenarios: ['after-school', 'late-night', 'rainy-day', 'weekend-hangout'], pairing: '沉在锡纸碗底吸饱海鲜蒜汁的细粉最香。' },
        { id: 'rn-9', shortName: '酸辣粉', name: '手工酸辣红薯粉', subtitle: '陈醋红油配花生碎杂酱，红薯粉软糯弹牙', prepTime: '7分钟', spice: '中辣', tags: ['酸辣开胃', '糯韧劲道'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '要是还饿，配个刚烤出来的酥皮肉夹馍刚刚好。' },
        { id: 'rn-10', shortName: '鸡汤米线', name: '菌菇土鸡汤米线', subtitle: '慢炖清鸡汤配手撕鸡丝与菌菇，温和清甜', prepTime: '9分钟', spice: '不辣', tags: ['温和养胃', '清爽不腻'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '加个卤蛋，吃得干干净净没负担。' }
      ]
    },
    {
      id: 'regular-noodles',
      name: '面条铺子',
      shortName: '面条',
      art: 'assets/art-noodles.jpg',
      vibeTags: ['noodle', 'savory', 'warm'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: '吃面派',
        title: '讲究火候的干脆主义者',
        tribeShare: '9.2%',
        tagline: '不喜欢花里胡哨的噱头，面条够筋道、浇头够入味就足够让人开心。',
        mirror: '你做事情偏爱干脆利落，吃饭也一样。比起摆盘精致却吃不饱的漂亮饭，一碗热腾腾、根根挂满酱汁的好面最对你的脾气。',
        hiddenTrait: '小习惯：对面的软硬度有自己的隐形标准，拌面一定要拌到每根面条颜色均匀才肯下嘴。'
      },
      dishes: [
        { id: 'nd-1', shortName: '葱油拌面', name: '老上海葱油开洋拌面', subtitle: '慢熬焦香葱油拌细面，甜咸适口配虾米', prepTime: '7分钟', spice: '不辣', tags: ['葱香浓郁', '利落干拌'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '加一块现炸大排和煎蛋就是顶配。' },
        { id: 'nd-2', shortName: '红烧牛肉面', name: '红烧半筋半肉牛肉面', subtitle: '软糯牛筋配入味牛腱，浓醇红烧汤底', prepTime: '9分钟', spice: '微辣', tags: ['大块牛肉', '浓汤管饱'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself', 'weekend-hangout'], pairing: '夹一筷子酸菜放进牛肉汤里更提鲜。' },
        { id: 'nd-3', shortName: '重庆小面', name: '重庆豌杂小面', subtitle: '绵密耙豌豆配鲜炒杂酱，椒麻红油裹碱水面', prepTime: '7分钟', spice: '中辣', tags: ['豌豆绵密', '麻辣鲜香'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '点“干溜微辣”再加个煎蛋，豌豆泥裹面绝了。' },
        { id: 'nd-4', shortName: '西红柿鸡蛋面', name: '番茄滑蛋手擀面', subtitle: '沙瓤番茄炒出浓汁配蓬松炒蛋，手擀面筋道', prepTime: '8分钟', spice: '不辣', tags: ['家常踏实', '酸甜浓汁'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '选宽面条最能挂住番茄鸡蛋卤。' },
        { id: 'nd-5', shortName: '鲜虾云吞面', name: '港式鲜虾云吞竹升面', subtitle: '整颗虾仁云吞配大地鱼清汤与弹牙细面', prepTime: '8分钟', spice: '不辣', tags: ['虾肉弹牙', '清鲜利落'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'light-healthy', 'treat-yourself'], pairing: '云吞蘸一点点红醋更能吊出虾的鲜甜。' },
        { id: 'nd-6', shortName: '油泼面', name: '陕西油泼辣子扯面', subtitle: '热油现泼秦椒蒜末，宽厚手工扯面配脆豆芽', prepTime: '8分钟', spice: '微辣', tags: ['油泼蒜香', '宽面过瘾'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '端上来趁热赶紧拌开，配瓣生蒜或冰汽水超爽。' },
        { id: 'nd-7', shortName: '宜宾燃面', name: '宜宾芽菜花生燃面', subtitle: '甩干水分油亮干拌，芽菜花生碎配肉末香脆麻辣', prepTime: '7分钟', spice: '中辣', tags: ['芽菜脆香', '干香够味'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一碗店里的清淡豌豆尖面汤刚好解腻。' },
        { id: 'nd-8', shortName: '苏式焖肉面', name: '苏式枫镇大肉汤面', subtitle: '入口即化五花焖肉配清醇骨汤与细面', prepTime: '8分钟', spice: '不辣', tags: ['焖肉即化', '清醇鲜汤'], scenarios: ['quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '先把焖肉埋进热面底下焖十秒，肉脂融进汤里最香。' },
        { id: 'nd-9', shortName: '鸡丝凉面', name: '麻酱鸡丝凉面', subtitle: '二八麻酱配鸡胸丝与黄瓜丝，蒜水陈醋调味', prepTime: '6分钟', spice: '微辣可选', tags: ['麻酱浓香', '出餐飞快'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '淋半勺现炸辣椒油香气直接翻倍。' },
        { id: 'nd-10', shortName: '黄鱼面', name: '雪菜黄鱼煨面', subtitle: '奶白鱼汤配去骨嫩黄鱼片，雪里蕻提鲜', prepTime: '12分钟', spice: '不辣', tags: ['奶白鱼汤', '鲜美暖胃'], scenarios: ['rainy-day', 'late-night', 'treat-yourself', 'weekend-hangout'], pairing: '吃面之前先喝两勺滚烫的奶白鱼汤。' }
      ]
    },
    {
      id: 'braised-rice',
      name: '卤肉烩饭',
      shortName: '卤味盖饭',
      art: 'assets/art-rice.jpg',
      vibeTags: ['rice', 'savory', 'warm'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'budget-smart', 'late-night'],
      archetype: {
        code: '米饭派',
        title: '浓汁拌饭踏实型',
        tribeShare: '10.4%',
        tagline: '不管今天有多折腾，一勺浓稠卤汁浇在热白米饭上，心就定了。',
        mirror: '你是个讲究实在感的人，累了饿了的时候最讨厌踩雷。慢火炖得软烂入味的肉和浓汁盖在热米饭上，不用挑刺也不用等太久，每一口都是稳稳的满足。',
        hiddenTrait: '小习惯：对米饭和卤汁的比例很敏感，最喜欢让老板“多浇一勺卤汁”。'
      },
      dishes: [
        { id: 'br-1', shortName: '卤肉饭', name: '台式古早味卤肉饭', subtitle: '手切五花肉丁慢卤出胶质，配卤蛋与黄萝卜片', prepTime: '5分钟', spice: '不辣', tags: ['胶质浓香', '拌饭一流'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '把卤蛋压碎，和肉燥卤汁一起拌匀大口吃。' },
        { id: 'br-2', shortName: '黄焖鸡米饭', name: '黄焖鸡米饭', subtitle: '带骨嫩鸡腿肉炖土豆香菇，汤汁浓稠下饭', prepTime: '11分钟', spice: '微辣', tags: ['浓汁泡饭', '放学常客'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '加一份宽粉或者金针菇吸汤汁很绝。' },
        { id: 'br-3', shortName: '烧鸭叉烧饭', name: '广式蜜汁叉烧拼烧鸭饭', subtitle: '焦香蜜汁叉烧配脆皮烧鸭，淋甜豉油与酸梅酱', prepTime: '6分钟', spice: '不辣', tags: ['双拼过瘾', '皮脆肉香'], scenarios: ['after-school', 'quick-lunch', 'treat-yourself', 'weekend-hangout'], pairing: '烧鸭蘸酸梅酱解腻，米饭淋点烧腊豉油。' },
        { id: 'br-4', shortName: '猪脚饭', name: '隆江猪脚饭', subtitle: '软糯脱骨卤猪肘，配酸菜、卤蛋与卤豆干', prepTime: '5分钟', spice: '不辣', tags: ['软糯脱骨', '性价比王'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '记得蘸那碟灵魂蒜蓉白醋辣椒水，一点都不腻。' },
        { id: 'br-5', shortName: '萝卜牛腩饭', name: '柱侯萝卜焖牛腩饭', subtitle: '牛腩慢焖酥软，白萝卜吸饱浓醇肉汁', prepTime: '8分钟', spice: '不辣', tags: ['酥烂入味', '港式经典'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself'], pairing: '配一杯少冰冻柠茶清爽解腻。' },
        { id: 'br-6', shortName: '咖喱猪排饭', name: '厚切炸猪排咖喱蛋包饭', subtitle: '现炸酥脆猪排配温和醇厚咖喱与嫩滑蛋皮', prepTime: '11分钟', spice: '不辣', tags: ['外酥里嫩', '浓郁咖喱'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '留两块猪排不沾咖喱，单吃感受刚炸出来的酥脆。' },
        { id: 'br-7', shortName: '日式肥牛饭', name: '温泉蛋肥牛饭', subtitle: '甜咸洋葱肥牛铺满米饭，中间卧一颗流心温泉蛋', prepTime: '6分钟', spice: '不辣', tags: ['蛋液裹饭', '出餐极快'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '戳破温泉蛋裹着肥牛和红姜丝一起吃。' },
        { id: 'br-8', shortName: '照烧鸡腿饭', name: '照烧无骨鸡腿饭', subtitle: '整块去骨煎鸡腿淋甜醇照烧汁，配西兰花', prepTime: '8分钟', spice: '不辣', tags: ['去骨嫩肉', '稳妥不踩雷'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '微焦的鸡皮配着照烧汁拌饭最香。' },
        { id: 'br-9', shortName: '滑蛋牛肉饭', name: '黑椒滑蛋牛肉饭', subtitle: '嫩滑牛肉片配半熟炒滑蛋，淋黑胡椒洋葱汁', prepTime: '9分钟', spice: '微辣', tags: ['嫩滑浓香', '茶餐厅常客'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '滑蛋混进米饭里几乎不用怎么嚼就滑下去了。' }
      ]
    },
    {
      id: 'claypot-dishes',
      name: '煲仔砂锅',
      shortName: '煲仔砂锅',
      art: 'assets/art-claypot.jpg',
      vibeTags: ['claypot', 'warm', 'savory', 'broth'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: '砂锅派',
        title: '偏爱锅巴与热乎气的生活家',
        tribeShare: '6.8%',
        tagline: '愿意多等那十分钟，只为掀盖时滋啦作响的焦香和最后一口脆锅巴。',
        mirror: '你平时节奏不算急躁，懂得“好东西值得稍微等一下”。陶锅把热气锁得严严实实，吃到见底还烫嘴的温度，最能治好一整天的疲惫。',
        hiddenTrait: '小习惯：吃煲仔饭时最大的乐趣是用勺子沿着锅边把整片金黄锅巴完整铲下来。'
      },
      dishes: [
        { id: 'cp-1', shortName: '腊味煲仔饭', name: '广式腊味双拼煲仔饭', subtitle: '腊肠腊肉油脂渗进丝苗米，锅底结出金黄脆锅巴', prepTime: '14分钟', spice: '不辣', tags: ['金黄锅巴', '腊味焦香'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '淋上甜豉油后把盖子闷上30秒再拌，锅巴最脆。' },
        { id: 'cp-2', shortName: '窝蛋牛肉煲仔饭', name: '窝蛋嫩牛肉煲仔饭', subtitle: '陈皮腌牛肉配生窝蛋，趁砂锅滚烫拌匀', prepTime: '14分钟', spice: '不辣', tags: ['生蛋裹饭', '鲜嫩焦香'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '撒上葱花趁热把窝蛋搅进牛肉和米饭里。' },
        { id: 'cp-3', shortName: '肥牛粉丝煲', name: '金针菇肥牛粉丝砂锅', subtitle: '微辣骨汤煮肥牛、冻豆腐、响铃卷与龙口粉丝', prepTime: '10分钟', spice: '微辣', tags: ['咕嘟冒热气', '配菜丰富'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '单吃粉丝就够饱，胃口好再配小半碗米饭。' },
        { id: 'cp-4', shortName: '鲜虾粉丝煲', name: '蒜蓉开背虾粉丝煲', subtitle: '金银蒜蓉爆香大虾仁，底下粉丝吸透虾油鲜汁', prepTime: '13分钟', spice: '不辣', tags: ['蒜香海鲜', '粉丝入味'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '垫底的蒜香粉丝往往比虾还先被挑光。' },
        { id: 'cp-5', shortName: '啫啫鸡煲', name: '广式啫啫滑鸡煲', subtitle: '红葱头整蒜砂锅猛火生啫，鸡肉嫩滑焦香', prepTime: '13分钟', spice: '微辣可选', tags: ['滋滋锅气', '酱香下饭'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '砂锅端上桌还在响，配白米饭特别香。' },
        { id: 'cp-6', shortName: '海鲜豆腐汤饭', name: '韩式海鲜嫩豆腐汤锅饭', subtitle: '蛤蜊鲜虾微辣汤底，嫩豆腐一舀即化配米饭', prepTime: '11分钟', spice: '微辣', tags: ['热辣鲜爽', '暖身不腻'], scenarios: ['after-school', 'rainy-day', 'late-night', 'light-healthy'], pairing: '一勺嫩豆腐汤配一口米饭，额头微微出汗很舒服。' },
        { id: 'cp-7', shortName: '砂锅丸子煲', name: '小酥肉白菜丸子砂锅', subtitle: '小酥肉浸软在白胡椒浓汤里，配手打肉丸与甜白菜', prepTime: '10分钟', spice: '不辣', tags: ['白胡椒暖汤', '家常舒服'], scenarios: ['after-school', 'rainy-day', 'budget-smart', 'late-night'], pairing: '天凉的时候喝碗白胡椒肉丸汤特别暖胃。' }
      ]
    },
    {
      id: 'stir-fries',
      name: '现炒盖码',
      shortName: '现炒盖饭',
      art: 'assets/art-wok.jpg',
      vibeTags: ['wok', 'zesty', 'rice', 'savory'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: '锅气派',
        title: '非现炒不欢的痛快干饭人',
        tribeShare: '9.5%',
        tagline: '拒绝温吞的料理包，大铁锅猛火爆炒出来的油亮锅气才叫吃饭。',
        mirror: '你今天需要一点直接、鲜活的多巴胺。刚出锅还冒着白烟的现炒浇头连菜带汁往热米饭上一盖，三下五除二拌匀大口吃，痛快又解压。',
        hiddenTrait: '小习惯：路过厨房明档听到铁勺碰铁锅的声音就会觉得这家店肯定好吃。'
      },
      dishes: [
        { id: 'sf-1', shortName: '辣椒炒肉饭', name: '湘式辣椒炒肉盖码饭', subtitle: '螺丝椒干煸出虎皮，配土猪肉片大火快炒', prepTime: '8分钟', spice: '中辣', tags: ['猛火现炒', '巨下饭'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '豆豉肉汁拌进米饭里，不知不觉就能见底。' },
        { id: 'sf-2', shortName: '鱼香肉丝饭', name: '川味鱼香肉丝盖饭', subtitle: '酸甜微辣口，笋丝木耳脆爽配滑嫩里脊丝', prepTime: '8分钟', spice: '微辣', tags: ['酸甜微辣', '经典不出错'], scenarios: ['after-school', 'quick-lunch', 'budget-smart'], pairing: '加个焦边荷包蛋盖在上面更加分。' },
        { id: 'sf-3', shortName: '西红柿炒鸡蛋饭', name: '番茄炒蛋盖浇饭', subtitle: '蓬松大块炒鸡蛋裹满酸甜浓郁的番茄红汁', prepTime: '6分钟', spice: '不辣', tags: ['出餐最快', '家常治愈'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '不知道吃啥时的安全牌，番茄汁拌饭永远好吃。' },
        { id: 'sf-4', shortName: '干炒牛河', name: '广式猛火干炒牛河', subtitle: '大片嫩牛肉配绿豆芽韭黄，河粉油润焦香不碎', prepTime: '7分钟', spice: '不辣', tags: ['十足锅气', '焦香滑爽'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout'], pairing: '配一小碟广式蒜蓉辣椒酱提味。' },
        { id: 'sf-5', shortName: '小炒黄牛肉饭', name: '小炒黄牛肉拌饭', subtitle: '鲜切黄牛肉配小米辣芹菜香菜大火锁汁', prepTime: '9分钟', spice: '中辣', tags: ['鲜辣带劲', '肉嫩汁浓'], scenarios: ['after-school', 'quick-lunch', 'treat-yourself', 'weekend-hangout'], pairing: '整盘浇头直接倒进大碗饭里拌开最过瘾。' },
        { id: 'sf-6', shortName: '宫保鸡丁饭', name: '宫保鸡丁盖饭', subtitle: '嫩滑鸡腿丁配香脆花生米，甜酸微辣糊辣口', prepTime: '8分钟', spice: '微辣', tags: ['花生香脆', '甜辣适口'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'weekend-hangout'], pairing: '鸡丁嫩、花生脆，每一勺口感都很丰富。' },
        { id: 'sf-7', shortName: '荷包蛋炒肉饭', name: '农家一碗香盖饭', subtitle: '焦边荷包蛋切块回锅，和五花肉青红椒一起爆炒', prepTime: '8分钟', spice: '微辣', tags: ['煎蛋吸汁', '家常浓香'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '吸饱了肉汤酱油香的煎蛋块比肉还抢手。' },
        { id: 'sf-8', shortName: '虾仁蛋炒饭', name: '鲜虾仁黄金蛋炒饭', subtitle: '米粒干爽分明裹满蛋香，配弹牙大虾仁与葱花', prepTime: '9分钟', spice: '不辣', tags: ['粒粒分明', '清爽鲜香'], scenarios: ['quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '配一碗紫菜蛋花汤顺口又舒服。' }
      ]
    },
    {
      id: 'dumplings-buns',
      name: '饺子包点',
      shortName: '饺子馄饨',
      art: 'assets/art-wok.jpg',
      vibeTags: ['soft', 'warm', 'crispy', 'savory'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'budget-smart', 'light-healthy'],
      archetype: {
        code: '面点派',
        title: '钟情一口爆汁的细节控',
        tribeShare: '7.4%',
        tagline: '薄皮里包着滚烫鲜汤或脆底肉馅，一口一个，份量刚好不撑肚。',
        mirror: '你今天不想吃太沉重油腻的大餐，但也不想糊弄。手工包的饺子、生煎或抄手有肉有菜有热汤，节奏轻巧，吃完胃里刚刚好八分饱。',
        hiddenTrait: '小习惯：吃生煎和小笼包很有耐心，一定会先咬开一个小口吹凉吸完汤再吃。'
      },
      dishes: [
        { id: 'db-1', shortName: '生煎包', name: '脆底生煎包配牛肉粉丝汤', subtitle: '底部煎得金黄酥脆撒满芝麻，里面一包鲜肉热汤', prepTime: '8分钟', spice: '不辣', tags: ['脆底爆汁', '配汤绝佳'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '四只生煎配一碗咖喱牛肉粉丝汤，雷打不动的经典。' },
        { id: 'db-2', shortName: '红油抄手', name: '四川红油抄手', subtitle: '滑嫩薄皮包鲜肉馅，淋满熟油海椒与蒜水', prepTime: '7分钟', spice: '中辣', tags: ['皮滑馅大', '红油香浓'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一碗红糖冰粉或者甜豆浆解辣刚好。' },
        { id: 'db-3', shortName: '玉米鲜虾水饺', name: '玉米鲜虾仁水饺', subtitle: '清甜水果玉米粒配整颗虾仁猪肉馅', prepTime: '9分钟', spice: '不辣', tags: ['清甜弹牙', '干净温和'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'rainy-day'], pairing: '蘸一点陈醋滴两滴香油最提鲜。' },
        { id: 'db-4', shortName: '三鲜锅贴', name: '冰花三鲜锅贴', subtitle: '底部带着金黄酥脆冰花，韭菜鸡蛋虾仁馅鲜香', prepTime: '10分钟', spice: '不辣', tags: ['咔滋脆底', '焦香四溢'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配碗温热的小米粥或者绿豆沙很舒服。' },
        { id: 'db-5', shortName: '蟹粉小笼包', name: '蟹粉鲜肉小笼包', subtitle: '薄透面皮裹着金黄蟹油与鲜肉汤汁，配姜丝醋', prepTime: '10分钟', spice: '不辣', tags: ['鲜甜汤包', '精致解馋'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '夹起轻轻蘸点姜丝镇江香醋再入口。' },
        { id: 'db-6', shortName: '鲜肉大馄饨', name: '紫菜虾皮荠菜大馄饨', subtitle: '清汤撒紫菜虾皮蛋皮丝，大个头荠菜鲜肉馄饨', prepTime: '7分钟', spice: '不辣', tags: ['清鲜落胃', '温和不腻'], scenarios: ['after-school', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '撒一丁点白胡椒粉，热乎乎喝完特别舒坦。' }
      ]
    },
    {
      id: 'light-bowls',
      name: '轻食三明治',
      shortName: '轻食简餐',
      art: 'assets/art-fresh.jpg',
      vibeTags: ['fresh', 'light', 'crispy'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'],
      archetype: {
        code: '清爽派',
        title: '吃完不想犯困的利落派',
        tribeShare: '6.1%',
        tagline: '要吃饱也要吃完浑身轻松，焦香面包、嫩肉和鲜蔬搭在一起最干净。',
        mirror: '你今天更在意吃完之后的身体状态——不想满嘴重油重盐，也不想吃完困得睁不开眼。一份热压三明治或配料丰富的波奇饭，清爽又有满足感。',
        hiddenTrait: '小习惯：不爱啃纯草沙拉，但对牛油果、嫩煎鸡腿排和热压拉丝芝士毫无抵抗力。'
      },
      dishes: [
        { id: 'lb-1', shortName: '三文鱼波奇饭', name: '三文鱼牛油果波奇饭', subtitle: '厚切三文鱼丁配牛油果、毛豆海草与微酸寿司饭', prepTime: '6分钟', spice: '不辣', tags: ['清爽鲜甜', '吃完不困'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '酱汁选焙煎芝麻酱或者微辣蛋黄酱都很搭。' },
        { id: 'lb-2', shortName: '牛肉帕尼尼', name: '黑椒牛肉芝士热压帕尼尼', subtitle: '面包外皮压出焦脆条纹，内夹拉丝芝士与牛肉片', prepTime: '7分钟', spice: '不辣', tags: ['热压焦脆', '芝士拉丝'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '配一杯冰美式或者鲜榨橙汁干脆利落。' },
        { id: 'lb-3', shortName: '香煎鸡腿排沙拉', name: '香煎鸡腿排烤南瓜温沙拉', subtitle: '温热烤南瓜口蘑打底，配多汁去皮煎鸡腿排', prepTime: '8分钟', spice: '不辣', tags: ['温热不生冷', '高蛋白'], scenarios: ['quick-lunch', 'light-healthy', 'after-school'], pairing: '热乎的烤蔬菜配嫩鸡肉，完全没有“吃草感”。' },
        { id: 'lb-4', shortName: '牛肉滑蛋贝果', name: '烟熏牛肉滑蛋全麦贝果', subtitle: '烘烤韧劲贝果抹黑椒奶酪，夹嫩滑炒蛋与牛肉', prepTime: '6分钟', spice: '不辣', tags: ['越嚼越香', '方便拿取'], scenarios: ['after-school', 'quick-lunch', 'light-healthy'], pairing: '让店里对半切开包好，拿着吃很省事。' },
        { id: 'lb-5', shortName: '墨西哥鸡肉卷', name: '炙烤鸡肉牛油果卷饼', subtitle: '微焦薄饼紧裹烤鸡肉、酸爽番茄莎莎酱与玉米', prepTime: '7分钟', spice: '微辣', tags: ['酸爽开胃', '一口咬满'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '莎莎酱的番茄酸香很解腻，一口下去层次超多。' }
      ]
    },
    {
      id: 'global-solo',
      name: '异国风味',
      shortName: '日韩东南亚',
      art: 'assets/art-fresh.jpg',
      vibeTags: ['fresh', 'zesty', 'broth', 'savory'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'light-healthy'],
      archetype: {
        code: '尝鲜派',
        title: '想换个口味透透气的好奇派',
        tribeShare: '7.9%',
        tagline: '平时常吃的有点腻了，换碗越南河粉、泰式打抛饭或豚骨拉面瞬间开胃。',
        mirror: '你今天其实不是不饿，只是对千篇一律的家常味有点审美疲劳。来点青柠香茅的酸爽，或者日式浓汤炙烤的焦香，味觉一换心情也跟着新鲜起来。',
        hiddenTrait: '小习惯：菜单上有特色香料或流心蛋、青柠角之类的小配料时，总会忍不住点来试试。'
      },
      dishes: [
        { id: 'gs-1', shortName: '越南牛肉河粉', name: '越南火车头生熟牛肉河粉', subtitle: '清甜牛骨汤现烫生牛肉片与牛丸，配青柠九层塔', prepTime: '8分钟', spice: '微辣可选', tags: ['清甜鲜汤', '青柠提鲜'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout'], pairing: '吃前挤半颗青柠汁进去，鲜味一下子就出来了。' },
        { id: 'gs-2', shortName: '豚骨拉面', name: '博多黑蒜油豚骨拉面', subtitle: '乳白猪骨浓汤配炙烤叉烧、木耳丝与溏心卤蛋', prepTime: '9分钟', spice: '不辣', tags: ['浓醇猪骨汤', '溏心卤蛋'], scenarios: ['after-school', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '能选面条硬度的话选“偏硬”，挂汤口感最好。' },
        { id: 'gs-3', shortName: '泰式打抛饭', name: '泰式罗勒打抛猪肉煎蛋饭', subtitle: '九层塔辣椒大火快炒肉碎，配脆边流心煎蛋与香米', prepTime: '8分钟', spice: '中辣', tags: ['咸香微辣', '极速空盘'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '流心蛋黄戳破混进肉碎里，配杯泰式柠檬茶绝了。' },
        { id: 'gs-4', shortName: '海南鸡饭', name: '新加坡海南鸡饭', subtitle: '滑嫩去骨白切鸡配鸡油香米饭，附姜蓉甜酱油辣椒三酱', prepTime: '6分钟', spice: '微辣可选', tags: ['鸡油香米', '皮滑肉嫩'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '深色甜酱油浇一点在鸡油饭上特别香。' },
        { id: 'gs-5', shortName: '石锅拌饭', name: '韩式肥牛石锅拌饭', subtitle: '五色蔬菜肥牛铺在热石锅上，拌太阳蛋与韩式甜辣酱', prepTime: '10分钟', spice: '微辣', tags: ['焦脆锅巴', '拌着解压'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '拌匀后用勺子往石锅壁压一压，能贴出脆锅巴。' },
        { id: 'gs-6', shortName: '冬阴功汤面', name: '泰式冬阴功海鲜面', subtitle: '香茅柠檬叶酸辣椰奶汤底，配大虾鱿鱼圈与劲道面', prepTime: '10分钟', spice: '中辣', tags: ['酸辣椰香', '一秒开胃'], scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '没胃口的时候喝口酸辣冬阴功汤立刻精神。' },
        { id: 'gs-7', shortName: '鳗鱼饭', name: '日式炭烤蒲烧鳗鱼饭', subtitle: '厚切烤鳗鱼刷甜醇蒲烧汁铺满热米饭，撒海苔芝麻', prepTime: '12分钟', spice: '不辣', tags: ['软糯脂香', '犒劳首选'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '撒一点点山椒粉能中和油脂感，更显鳗鱼鲜甜。' }
      ]
    },
    {
      id: 'street-snacks',
      name: '街头小吃碗',
      shortName: '小吃麻辣烫',
      art: 'assets/art-wok.jpg',
      vibeTags: ['street', 'zesty', 'crispy', 'warm'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['after-school', 'late-night', 'budget-smart', 'weekend-hangout', 'quick-lunch'],
      archetype: {
        code: '小吃派',
        title: '自在随性的街头寻味人',
        tribeShare: '8.9%',
        tagline: '谁规定一顿饭非得规规矩矩？想吃的每样夹一点才是真快乐。',
        mirror: '你今天不想一本正经地吃正餐，就想吃点接地气、香气直白的小吃——麻酱裹满的麻辣烫，或者脆掉渣的肉夹馍配凉皮，轻松自在最开心。',
        hiddenTrait: '小习惯：选麻辣烫配菜时总有几样每次必拿的固定班底，少一样都觉得不完整。'
      },
      dishes: [
        { id: 'ss-1', shortName: '麻辣烫', name: '老式黏糊麻酱麻辣烫', subtitle: '浓醇麻酱裹满牛筋面、响铃卷、午餐肉与青菜', prepTime: '9分钟', spice: '微辣', tags: ['麻酱浓香', '自由选菜'], scenarios: ['after-school', 'late-night', 'budget-smart', 'rainy-day'], pairing: '备注多麻酱、加蒜水和一点陈醋，味道最正。' },
        { id: 'ss-2', shortName: '肉夹馍凉皮', name: '麻酱凉皮配腊汁肉夹馍', subtitle: '爽滑红油麻酱面筋凉皮，配刚烤酥的白吉馍卤肉', prepTime: '5分钟', spice: '微辣', tags: ['一脆一滑', '黄金搭档'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '再来一瓶冰镇橙味汽水，干湿冷热全齐了。' },
        { id: 'ss-3', shortName: '烤冷面', name: '加料全家福东北烤冷面', subtitle: '酸甜微辣刷酱，卷鸡蛋、烤肠、金针菇与洋葱香菜', prepTime: '6分钟', spice: '微辣', tags: ['酸甜软韧', '解馋神器'], scenarios: ['after-school', 'late-night', 'budget-smart'], pairing: '配杯冰柠檬水边看剧边吃超惬意。' },
        { id: 'ss-4', shortName: '钵钵鸡', name: '乐山红油钵钵鸡配鸡汤饭', subtitle: '红油芝麻冷串入味，无骨鸡爪、贡菜、藕片配热汤饭', prepTime: '5分钟', spice: '中辣', tags: ['红油冷串', '越吃越香'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout'], pairing: '冷串配一碗温热的芽菜鸡汤饭，肠胃很舒服。' },
        { id: 'ss-5', shortName: '盐酥鸡卤肉面', name: '盐酥鸡甘梅地瓜配小拌面', subtitle: '九层塔现炸无骨盐酥鸡、甜糯地瓜条配小份卤肉面', prepTime: '9分钟', spice: '微辣可选', tags: ['酥脆解馋', '放学快乐餐'], scenarios: ['after-school', 'late-night', 'weekend-hangout'], pairing: '趁热先吃炸得酥脆的九层塔叶和盐酥鸡。' },
        { id: 'ss-6', shortName: '关东煮', name: '昆布高汤关东煮配烤饭团', subtitle: '清甜昆布汤煮福袋、白萝卜、魔芋丝与鱼丸', prepTime: '4分钟', spice: '不辣', tags: ['清甜热汤', '轻巧夜宵'], scenarios: ['after-school', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '吸透昆布汤的白萝卜蘸一点甜辣酱最好吃。' }
      ]
    },
    {
      id: 'congee-soups',
      name: '暖心粥汤',
      shortName: '砂锅粥炖汤',
      art: 'assets/art-claypot.jpg',
      vibeTags: ['soft', 'warm', 'broth', 'light'],
      minDiners: 1,
      maxDiners: 2,
      scenarios: ['rainy-day', 'late-night', 'light-healthy', 'after-school', 'quick-lunch'],
      archetype: {
        code: '暖胃派',
        title: '懂得给肠胃放个假的温柔派',
        tribeShare: '5.3%',
        tagline: '今天不想重油重辣，一碗熬到绵滑的热粥或清亮炖汤最养人。',
        mirror: '你的身体在提醒你今天适合吃得轻柔一点。绵密滚烫的米粥或隔水慢炖的原盅热汤，喝下去胃里暖融融的，整个人都能松一口气。',
        hiddenTrait: '小习惯：喝粥喜欢配点脆油条、小咸菜或蒸点，软糯里带点脆口才不单调。'
      },
      dishes: [
        { id: 'cs-1', shortName: '皮蛋瘦肉粥', name: '广式皮蛋瘦肉粥配油条', subtitle: '熬到开花绵滑的米粥配嫩肉丝皮蛋，附现炸油条', prepTime: '7分钟', spice: '不辣', tags: ['绵密顺滑', '落胃舒服'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '油条剪段泡进热粥里半秒，半脆半软最香。' },
        { id: 'cs-2', shortName: '海鲜砂锅粥', name: '潮汕鲜虾干贝砂锅粥', subtitle: '米粒吸满海鲜甜味，配开背鲜虾、干贝丝与冬菜', prepTime: '13分钟', spice: '不辣', tags: ['鲜甜海味', '热乎滚烫'], scenarios: ['late-night', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '一点点潮汕冬菜和芹菜粒就能把鲜味全提出来。' },
        { id: 'cs-3', shortName: '排骨炖汤饭', name: '茶树菇排骨炖盅配荷叶饭', subtitle: '隔水慢炖清亮排骨汤，配一笼荷叶香蒸饭', prepTime: '6分钟', spice: '不辣', tags: ['少油干净', '清甜原汤'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'after-school'], pairing: '先喝半盅热汤润润嗓子，再吃荷叶饭。' },
        { id: 'cs-4', shortName: '花胶鸡汤饭', name: '金汤鸡肉脆米泡饭', subtitle: '浓醇金黄鸡高汤配嫩鸡腿肉，吃前撒一把脆米', prepTime: '9分钟', spice: '不辣', tags: ['浓醇金汤', '咔滋脆米'], scenarios: ['rainy-day', 'late-night', 'treat-yourself', 'light-healthy'], pairing: '脆米吃前再倒进去，泡在浓汤里依然脆脆的。' }
      ]
    },

    // =====================================================
    // 多人欢聚 6 大方向（minDiners: 2+）
    // =====================================================
    {
      id: 'hotpot-feast',
      name: '火锅局',
      shortName: '火锅',
      art: 'assets/art-feast.jpg',
      vibeTags: ['feast', 'warm', 'broth', 'zesty'],
      minDiners: 2,
      maxDiners: 12,
      scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself', 'light-healthy'],
      archetype: {
        code: '火锅组',
        title: '边涮边聊的气氛担当',
        tribeShare: '9.8%',
        tagline: '众口难调的时候选火锅永远不会错，一口锅把所有人的喜好都照顾到。',
        mirror: '几个人凑在一起最怕等菜冷场。热锅咕嘟一开，爱吃辣的涮红汤、吃清淡的捞番茄或清汤，各自调碗满意的蘸料，话匣子自然就打开了。',
        hiddenTrait: '饭桌默契：桌上总有一位掌控全局的朋友负责下虾滑、记毛肚秒数。'
      },
      dishes: [
        { id: 'hp-1', shortName: '番茄鸳鸯火锅', name: '牛油红汤拼番茄鸳鸯火锅', subtitle: '一边麻辣过瘾一边浓汤酸甜，毛肚肥牛虾滑全安排', prepTime: '10分钟', spice: '辣度自由', tags: ['众口皆宜', '聚餐首选'], scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '开涮前先盛一碗番茄汤加牛肉粒和芹菜粒喝。' },
        { id: 'hp-2', shortName: '潮汕牛肉火锅', name: '潮汕鲜切黄牛肉火锅', subtitle: '清汤锅底涮现切吊龙、匙柄与五花趾，配沙茶酱', prepTime: '8分钟', spice: '不辣', tags: ['鲜嫩肉香', '清爽不腻'], scenarios: ['after-school', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '沙茶酱加炸蒜酥和芹菜末是最地道的蘸法。' },
        { id: 'hp-3', shortName: '椰子鸡火锅', name: '海南椰子水文昌鸡火锅', subtitle: '现砍青椰水煮脆嫩鸡肉，配沙姜青柠小金桔酱油', prepTime: '10分钟', spice: '微辣蘸水', tags: ['汤甜肉嫩', '身上不留味'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '鸡肉熟了先每人盛一碗清甜椰子鸡汤。' },
        { id: 'hp-4', shortName: '贵州酸汤火锅', name: '贵州红酸汤肥牛鱼火锅', subtitle: '自然发酵红酸汤煮嫩鱼片与肥牛，滴木姜子油提香', prepTime: '12分钟', spice: '中辣', tags: ['酸辣开胃', '木姜子清香'], scenarios: ['rainy-day', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '蘸水里加点脆哨和腐乳更香。' },
        { id: 'hp-5', shortName: '铜锅涮肉', name: '老北京炭火铜锅涮羊肉', subtitle: '清汤铜锅涮手切鲜羊肉，蘸浓醇二八麻酱配烧饼', prepTime: '8分钟', spice: '不辣', tags: ['麻酱醇厚', '配芝麻烧饼'], scenarios: ['rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '配两颗脆甜糖蒜和刚烤热的麻酱烧饼绝配。' },
        { id: 'hp-6', shortName: '寿喜烧', name: '日式和牛寿喜烧', subtitle: '黄油煎香大片肥牛加甜醇寿喜汁慢煮，蘸生食蛋液', prepTime: '10分钟', spice: '不辣', tags: ['甜咸奶香', '嫩滑入味'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself'], pairing: '滚烫牛肉裹一圈冰凉顺滑的蛋液入口最嫩。' }
      ]
    },
    {
      id: 'shared-wok-table',
      name: '中式小馆炒菜',
      shortName: '中式炒菜',
      art: 'assets/art-feast.jpg',
      vibeTags: ['feast', 'wok', 'savory', 'rice'],
      minDiners: 2,
      maxDiners: 12,
      scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night', 'budget-smart'],
      archetype: {
        code: '点菜组',
        title: '讲究荤素搭配的实在派',
        tribeShare: '8.7%',
        tagline: '点几道现炒招牌菜摆在桌中间，有荤有素有热汤，配米饭最踏实。',
        mirror: '你们想好好坐下来吃顿有烟火气的正餐。酸甜硬菜、香辣下饭菜再配盘清爽青菜，每个人都能夹到爱吃的，聊天也不用忙着顾锅。',
        hiddenTrait: '饭桌默契：点菜人数再多，最后总会有人记得补一句“再来个青菜和汤吧”。'
      },
      dishes: [
        { id: 'sw-1', shortName: '家常菜馆', name: '糖醋小排 + 麻婆豆腐 + 蒜蓉时蔬', subtitle: '酸甜排骨开胃、麻辣豆腐拌饭、清爽青菜解腻', prepTime: '15分钟', spice: '微辣', tags: ['经典搭配', '不挑口味'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '人多再加一碗西红柿蛋汤就齐活了。' },
        { id: 'sw-2', shortName: '湘菜馆', name: '小炒黄牛肉 + 剁椒鱼头 + 手撕包菜', subtitle: '猛火湘菜鲜辣下饭，鱼头汤汁还能拌份清水面', prepTime: '16分钟', spice: '中辣', tags: ['锅气十足', '下饭神器'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '点一扎冰镇酸梅汤或者柠檬水边吃边解辣。' },
        { id: 'sw-3', shortName: '粤菜茶餐厅', name: '烧鹅叉烧双拼 + 啫啫芥兰 + 老火汤', subtitle: '脆皮烧腊配酸梅酱，玉米排骨老火汤清甜润口', prepTime: '14分钟', spice: '不辣', tags: ['不辣鲜美', '吃完舒服'], scenarios: ['quick-lunch', 'weekend-hangout', 'treat-yourself', 'light-healthy'], pairing: '不吃辣的朋友在场时选粤菜馆最稳妥。' },
        { id: 'sw-4', shortName: '川菜馆', name: '沸腾水煮鱼 + 干煸四季豆 + 红糖糍粑', subtitle: '麻辣滑嫩鱼片配干香四季豆，外酥里糯红糖糍粑收尾', prepTime: '18分钟', spice: '中辣', tags: ['麻辣过瘾', '有辣有甜'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '吃一口辣鱼片再咬一口蘸满黄豆粉的红糖糍粑。' },
        { id: 'sw-5', shortName: '江浙菜', name: '外婆红烧肉 + 清炒虾仁 + 腌笃鲜', subtitle: '浓油赤酱软糯红烧肉，配清弹虾仁与鲜笋汤', prepTime: '16分钟', spice: '不辣', tags: ['微甜醇厚', '精致聚餐'], scenarios: ['weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '红烧肉里的卤蛋和百叶结拌饭绝佳。' }
      ]
    },
    {
      id: 'dry-pot-trays',
      name: '干锅烤鱼焖锅',
      shortName: '香锅烤鱼',
      art: 'assets/art-claypot.jpg',
      vibeTags: ['feast', 'zesty', 'wok', 'warm'],
      minDiners: 2,
      maxDiners: 8,
      scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'treat-yourself', 'budget-smart'],
      archetype: {
        code: '一锅组',
        title: '懒得一道道点菜的痛快派',
        tribeShare: '7.6%',
        tagline: '选个主锅再把爱吃的配菜全加进去，满满一盘端上来越煮越入味。',
        mirror: '不想拿着厚菜单纠结半天，直接选口大锅最省心！烤鱼、香锅或者肉蟹煲一端上来热气腾腾，配菜吸饱汤汁比肉还香。',
        hiddenTrait: '饭桌默契：锅底的土豆片、腐竹、宽粉和年糕永远是最先被捞光的。'
      },
      dishes: [
        { id: 'dp-1', shortName: '麻辣香锅', name: '自选大盆麻辣香锅', subtitle: '藕片土豆午餐肉肥牛方便面一锅炒，干香麻辣', prepTime: '14分钟', spice: '辣度可选', tags: ['自由选菜', '干香下饭'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '每人报两样最爱吃的菜，记得加份方便面炒进去。' },
        { id: 'dp-2', shortName: '烤鱼', name: '炭火烤清江鱼（蒜香/青花椒）', subtitle: '焦脆鱼皮无小刺，魔芋结腐竹宽粉在鱼汤里越炖越香', prepTime: '18分钟', spice: '蒜香/微辣', tags: ['没有小刺', '配菜入味'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '蒜香味连平时不吃辣的同学也能吃得很开心。' },
        { id: 'dp-3', shortName: '肉蟹煲', name: '鸡爪明虾年糕肉蟹煲', subtitle: '软烂脱骨鸡爪配大虾肉蟹，年糕土豆吸满浓稠酱汁', prepTime: '16分钟', spice: '微辣', tags: ['鸡爪脱骨', '浓酱拌饭'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'budget-smart'], pairing: '挖两勺煲里的浓酱汁浇在米饭上拌着吃。' },
        { id: 'dp-4', shortName: '紫苏牛蛙锅', name: '紫苏牛蛙平锅 / 三汁焖锅', subtitle: '外焦里嫩蛙腿肉配清香紫苏，或甜咸鸡翅虾仁焖锅', prepTime: '16分钟', spice: '微辣', tags: ['紧实嫩滑', '香气浓郁'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '吃到差不多时加点高汤下份乌冬面收尾。' }
      ]
    },
    {
      id: 'bbq-grill-party',
      name: '烧烤与烤肉',
      shortName: '烤肉烧烤',
      art: 'assets/art-wok.jpg',
      vibeTags: ['feast', 'crispy', 'wok', 'street'],
      minDiners: 2,
      maxDiners: 12,
      scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'],
      archetype: {
        code: '烤肉组',
        title: '无肉不欢的夜宵气氛组',
        tribeShare: '7.1%',
        tagline: '听着烤盘滋滋冒油、拿生菜包块焦香五花肉，一天的压力全没了。',
        mirror: '你们这顿饭不光是为了填饱肚子，更是为了放松解馋。炭火烤串或韩式烤肉自带热闹松弛的气场，最适合边烤边聊。',
        hiddenTrait: '饭桌默契：总会有一个动手能力超强的朋友主动拿起夹子剪刀承包全场烤肉。'
      },
      dishes: [
        { id: 'bq-1', shortName: '韩式烤肉', name: '韩式厚切五花肉烤肉局', subtitle: '五花肉烤到两面焦黄，配烤泡菜蒜片包进脆生菜', prepTime: '8分钟', spice: '微辣', tags: ['生菜包肉', '小菜免费续'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '生菜叶里放片肉、一片烤蒜和泡菜一口塞最香。' },
        { id: 'bq-2', shortName: '烧烤撸串', name: '炭火羊肉串 + 蒜蓉茄子 + 烤面包片', subtitle: '孜然现烤肉串配蒜香粉丝整茄与酥甜烤吐司', prepTime: '14分钟', spice: '微辣', tags: ['夜宵灵魂', '丰俭由人'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '烤年糕和五花肉卷金针菇也是必点项。' },
        { id: 'bq-3', shortName: '日式烧肉', name: '日式炭火牛舌与和牛烧肉', subtitle: '厚切牛舌配鲜柠檬汁，雪花牛小排配葱盐温泉蛋饭', prepTime: '8分钟', spice: '不辣', tags: ['肉质细腻', '精致犒劳'], scenarios: ['weekend-hangout', 'treat-yourself', 'late-night'], pairing: '烤好的牛舌挤一点柠檬汁清爽弹牙。' }
      ]
    },
    {
      id: 'dim-sum-social',
      name: '广式点心局',
      shortName: '广式点心',
      art: 'assets/art-feast.jpg',
      vibeTags: ['feast', 'soft', 'light', 'savory'],
      minDiners: 2,
      maxDiners: 10,
      scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'light-healthy'],
      archetype: {
        code: '茶点组',
        title: '每样都想尝两口的精致派',
        tribeShare: '5.5%',
        tagline: '一笼三四件，摆满一桌竹笼，咸的甜的脆的糯的一次全吃到。',
        mirror: '不想吃满桌大油大辣，点心局最舒服从容。虾饺、红米肠、凤爪、流沙包每样分着吃一两颗，花样多又不撑。',
        hiddenTrait: '饭桌默契：嘴上说着吃饱了，看到菜单上的流沙包或杨枝甘露还是会再加一份。'
      },
      dishes: [
        { id: 'ds-1', shortName: '广式早茶点心', name: '虾饺 + 金沙红米肠 + 豉汁凤爪 + 流沙包', subtitle: '外软内脆鲜虾红米肠、软糯凤爪与咸甜爆浆流沙包', prepTime: '12分钟', spice: '不辣', tags: ['花样丰富', '聊天好局'], scenarios: ['quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '红米肠蘸花生酱和酱油两种蘸料都试试。' },
        { id: 'ds-2', shortName: '小笼包鸭血粉丝', name: '小笼生煎 + 鸭血粉丝汤 + 酒酿圆子', subtitle: '江南包点配热乎鸭血粉丝汤，小甜汤清爽收尾', prepTime: '10分钟', spice: '不辣', tags: ['清爽实惠', '出餐很快'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'rainy-day', 'budget-smart'], pairing: '有汤有包有甜品，人均不高还吃得很精致。' }
      ]
    },
    {
      id: 'western-global-share',
      name: '披萨西餐与泰菜',
      shortName: '披萨泰餐',
      art: 'assets/art-fresh.jpg',
      vibeTags: ['feast', 'fresh', 'crispy', 'zesty'],
      minDiners: 2,
      maxDiners: 10,
      scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night'],
      archetype: {
        code: '西式泰餐组',
        title: '轻松分食的周末松弛派',
        tribeShare: '5.9%',
        tagline: '一人拿一角热乎拉丝披萨，或者来桌酸甜椰香的泰菜，自带放假感。',
        mirror: '想换换中餐以外的聚会口味。手工披萨烤翅或者泰式咖喱冬阴功色彩明快、分食方便，坐下来就有种轻松放假的感觉。',
        hiddenTrait: '饭桌默契：披萨和薯条刚上桌的前五分钟，大家手速总是出奇一致。'
      },
      dishes: [
        { id: 'wg-1', shortName: '双拼披萨烤翅', name: '手工薄底双拼披萨 + 烤鸡翅 + 肉酱意面', subtitle: '现烤拉丝双拼披萨配蜂蜜芥末烤翅与沙拉', prepTime: '15分钟', spice: '不辣', tags: ['芝士拉丝', '分食方便'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '点双拼披萨一次能吃到两种口味最划算。' },
        { id: 'wg-2', shortName: '泰式料理', name: '泰式黄咖喱虾/蟹 + 冬阴功汤 + 炭烤猪颈肉', subtitle: '椰香黄咖喱拌泰国香米饭，配芒果糯米饭收尾', prepTime: '16分钟', spice: '微辣', tags: ['酸辣椰香', '超开胃'], scenarios: ['weekend-hangout', 'treat-yourself', 'after-school'], pairing: '浓郁黄咖喱汁直接浇在香米饭上拌着吃。' },
        { id: 'wg-3', shortName: '手作汉堡薯条', name: '厚切和牛汉堡 + 松露粗薯条分享局', subtitle: '多汁厚肉饼汉堡配现炸粗薯条、炸鸡块与奶昔', prepTime: '11分钟', spice: '不辣', tags: ['扎实肉饼', '放学解压'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '刚炸出来的粗薯条蘸松露酱或奶昔都好吃。' }
      ]
    }
  ]
};
