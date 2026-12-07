// 「今天吃什么」全量美食与多维情绪天气数据库 v8
// 16 大品类共 237 道精选美食（每个大类 12–18 道）
// 5 大可多选维度（天气 / 心情 / 状态 / 口味 / 过敏忌口），每类 10 个选项（共 50 项）
// 自然生活化表达：兼顾随机感、参与感、惊喜感与真诚不油腻的“被夸感”

window.WHAT_TO_EAT_DATA = {
  scenarios: [
    { id: 'after-school', label: '放学/下班后', tagline: '刚忙完松口气，想吃口热乎管饱还不折腾的' },
    { id: 'quick-lunch', label: '赶时间午餐', tagline: '出餐利落、吃完清爽，下午还不犯困' },
    { id: 'late-night', label: '夜宵时刻', tagline: '忙到挺晚，想吃点熨帖落胃的安抚一下肠胃' },
    { id: 'rainy-day', label: '阴雨微凉天', tagline: '外面湿漉漉的，面前最好有碗冒热气的汤锅' },
    { id: 'light-healthy', label: '吃得清爽点', tagline: '今天不想太油腻，干净舒服刚刚好' },
    { id: 'weekend-hangout', label: '周末慢慢吃', tagline: '不赶时间，找家有滋味的小店坐下来慢慢吃' },
    { id: 'treat-yourself', label: '吃顿好的', tagline: '今天挺辛苦，点份平时舍不得加满料的招牌' },
    { id: 'budget-smart', label: '省钱吃踏实', tagline: '花小钱办大事，街头巷尾最实在的那一口' }
  ],

  dinerPresets: [
    { count: 1, label: '1 个人', sublabel: '一人食 · 先抽方向再选菜' },
    { count: 2, label: '2 个人', sublabel: '两个人搭伙吃' },
    { count: 4, label: '3–4 人', sublabel: '三五好友小聚' },
    { count: 6, label: '5 人以上', sublabel: '一桌人热闹聚餐' }
  ],

  // 5 大维度，全部支持多选（Multi-select），每组 10 个选项
  vibeDimensions: {
    weather: {
      label: '天气体感',
      multi: true,
      options: [
        { id: 'snowy', icon: '🌨️', shortLabel: '下雪天', boostTags: ['claypot', 'broth', 'warm', 'feast'], weatherScene: '外面飘着雪花、寒意清冽', dishBridge: '下雪天捧着这一口滚烫冒白烟的热乎劲儿，从指尖一直暖到胃里' },
        { id: 'sunny', icon: '🌤️', shortLabel: '冬日晴天', boostTags: ['fresh', 'crispy', 'savory'], weatherScene: '外面冬阳敞亮', dishBridge: '明快诱人的色泽和利落香气正好配今天难得的晴朗好天气' },
        { id: 'cloudy', icon: '☁️', shortLabel: '阴天多云', boostTags: ['rice', 'savory', 'noodle'], weatherScene: '天色柔和安静', dishBridge: '阴天最适合用一碗扎实醇厚的碳水稳住精气神' },
        { id: 'drizzle', icon: '🌦️', shortLabel: '绵绵小雨', boostTags: ['broth', 'warm', 'noodle'], weatherScene: '窗外飘着细雨、空气微潮', dishBridge: '端上来冒着白烟的热乎劲儿刚好把潮气挡在外面' },
        { id: 'downpour', icon: '🌧️', shortLabel: '哗哗冷雨', boostTags: ['claypot', 'broth', 'feast'], weatherScene: '外面雨下得正急', dishBridge: '听着雨声吃一口滚烫浓香的，安全感直接拉满' },
        { id: 'breezy', icon: '🍃', shortLabel: '寒风微起', boostTags: ['wok', 'noodle', 'street'], weatherScene: '起风的微凉时刻', dishBridge: '带点烟火锅气的香味最容易在风里勾起好胃口' },
        { id: 'chilly', icon: '🧣', shortLabel: '降温有点冷', boostTags: ['warm', 'claypot', 'broth'], weatherScene: '气温降下来有点冻人', dishBridge: '热汤热饭顺着喉咙暖进胃里，寒气一下就散了' },
        { id: 'freezing', icon: '❄️', shortLabel: '冻手冻脚', boostTags: ['claypot', 'warm', 'zesty'], weatherScene: '冷得想缩脖子', dishBridge: '吃到见底还烫嘴的温度，是冷天最实在的救星' },
        { id: 'muggy', icon: '🧊', shortLabel: '室内燥热', boostTags: ['fresh', 'zesty', 'light'], weatherScene: '暖气空调房里有点闷燥', dishBridge: '清爽开胃又不糊嘴的口感，吃起来润口又舒服' },
        { id: 'crisp', icon: '🍂', shortLabel: '干爽清冷', boostTags: ['savory', 'crispy', 'wok'], weatherScene: '干爽清冽的天气', dishBridge: '胃口正好打开，焦香入味的做法吃着格外过瘾' },
        { id: 'cozy_room', icon: '🏠', shortLabel: '窝在被窝/屋里', boostTags: ['rice', 'soft', 'street'], weatherScene: '舒舒服服窝在暖和屋里', dishBridge: '最适合边追剧放空、边慢悠悠独享这一份踏实美味' }
      ]
    },
    mood: {
      label: '此刻心情',
      multi: true,
      options: [
        { id: 'happy', icon: '🎈', shortLabel: '心情不错', boostTags: ['crispy', 'fresh', 'feast'], moodScene: '今天心情本来就挺明朗', praise: '能把普通日子过出好心情，你身上这股自带高光的松弛劲儿特别感染人。' },
        { id: 'relieved', icon: '😮‍💨', shortLabel: '刚忙完松口气', boostTags: ['warm', 'savory', 'rice'], moodScene: '刚把一堆事忙完松下弦来', praise: '能把事情一件件稳稳扛下来真的辛苦了，认真收工的你值得吃顿最顺心的。' },
        { id: 'wronged', icon: '🥺', shortLabel: '有点小委屈', boostTags: ['soft', 'warm', 'sweet'], moodScene: '心里藏着点没明说的小委屈', praise: '把情绪安安静静消化掉、还记得找好吃的哄自己，你这份体面又柔软的韧性真的很让人心疼又佩服。' },
        { id: 'stressed', icon: '🌀', shortLabel: '焦虑想解压', boostTags: ['zesty', 'wok', 'crispy'], moodScene: '脑子里事情多、想痛快解个压', praise: '越是忙乱越懂得先停下来好好吃顿饭稳住阵脚，说明你心里其实特别有章法。' },
        { id: 'bored', icon: '🥱', shortLabel: '无聊找点乐子', boostTags: ['street', 'zesty', 'fresh'], moodScene: '觉得日常有点平淡、想找点新鲜感', praise: '对生活保持好奇、愿意在吃上面找小惊喜的人，日子永远不会过得无趣。' },
        { id: 'treat', icon: '🎁', shortLabel: '想对自己好点', boostTags: ['feast', 'claypot', 'savory'], moodScene: '今天决定不将就、好好宠自己一回', praise: '懂得及时奖励自己的人最会生活——你努力付出的每一分力气都值得被温柔款待。' },
        { id: 'lonely', icon: '🌙', shortLabel: '想找点陪伴感', boostTags: ['warm', 'broth', 'claypot'], moodScene: '一个人安静待着、想要点温暖烟火气', praise: '能安安静静陪自己吃好一顿热饭，是特别高级的独立与自洽。' },
        { id: 'calm', icon: '🍵', shortLabel: '平静慢节奏', boostTags: ['light', 'soft', 'noodle'], moodScene: '心境平和、只想舒舒服服吃口顺眼的', praise: '不急不躁、清楚知道自己怎样最舒服，这份稳当的气场特别难得。' },
        { id: 'no_think', icon: '🎲', shortLabel: '不想动脑子', boostTags: ['rice', 'noodle', 'savory'], moodScene: '今天不想做选择题了', praise: '果断把小纠结交给运气、把宝贵精力留给正事，你活得比谁都清醒省心。' },
        { id: 'excited', icon: '✨', shortLabel: '有点小期待', boostTags: ['wok', 'feast', 'crispy'], moodScene: '心里揣着点盼头和小雀跃', praise: '眼里有光、对接下来发生的事抱有期待的你，连抽签手气都跟着旺起来了！' }
      ]
    },
    bodyState: {
      label: '身体状态',
      multi: true,
      options: [
        { id: 'starving', icon: '🍚', shortLabel: '饿扁了', boostTags: ['rice', 'wok', 'savory'], stateNote: '肚子已经饿得咕咕叫，必须上扎实管饱的硬货', praise: '干活专注到这么饿才来觅食，投入度满分，现在赶紧大口补能量！' },
        { id: 'peckish', icon: '🥢', shortLabel: '半饿垫一口', boostTags: ['street', 'soft', 'light'], stateNote: '还不算太饿，份量轻巧精致不撑肚刚刚好', praise: '不硬撑也不亏待胃口，你对自己身体信号的拿捏真的很精准。' },
        { id: 'brain_drained', icon: '🧠', shortLabel: '用脑过度', boostTags: ['savory', 'rice', 'warm'], stateNote: '脑细胞高强度转了半天，急需优质碳水和蛋白质回血', praise: '高强度动脑这么久还没敷衍对付一口，懂得科学给自己充电的你太聪明了。' },
        { id: 'sleepy', icon: '☕', shortLabel: '熬夜犯困', boostTags: ['zesty', 'fresh', 'broth'], stateNote: '有点缺觉发困，需要开胃提神又不给肠胃添堵的味道', praise: '扛着困意把今天撑下来已经超棒了，吃完这顿记得早点休息充饱电。' },
        { id: 'workout', icon: '💪', shortLabel: '刚运动完', boostTags: ['light', 'fresh', 'savory'], stateNote: '刚流完汗代谢在线，高蛋白又干净的搭配最合拍', praise: '说动就动的执行力太让人瑞思拜了！自律又会吃说的就是你。' },
        { id: 'cold_hands', icon: '🔥', shortLabel: '手脚发凉', boostTags: ['broth', 'claypot', 'warm'], stateNote: '手脚有点凉，最需要喝完额头微微发汗的热汤热煲', praise: '懂得顺着节气体感心疼自己、把身体暖热乎，比喝十杯热水都管用。' },
        { id: 'soft_stomach', icon: '🥣', shortLabel: '胃想吃软乎', boostTags: ['soft', 'broth', 'warm'], stateNote: '今天肠胃想偷个懒，软糯顺滑好消化的最贴心', praise: '温柔倾听肠胃感受、不逞强乱吃重口，你真的把生活打理得很妥帖。' },
        { id: 'dry_throat', icon: '🍐', shortLabel: '口干想喝汤', boostTags: ['broth', 'light', 'soft'], stateNote: '嗓子有点干，汤水丰盈清润的吃着最顺畅', praise: '及时给身体补水润燥，这份润物细无声的自我照顾特别加分。' },
        { id: 'clean_body', icon: '🥗', shortLabel: '想吃清爽少油', boostTags: ['light', 'fresh'], stateNote: '不想满嘴厚油重盐，吃完嘴巴清爽、浑身轻快最重要', praise: '审美和饮食习惯一样干净利落，吃完神清气爽的状态最迷人。' },
        { id: 'budget', icon: '🪙', shortLabel: '月底省钱吃好', boostTags: ['street', 'noodle', 'rice'], stateNote: '预算精打细算但绝不降低美味标准，性价比拉满', praise: '花小钱也能精准吃出幸福感，会过日子又有品味的宝藏选手非你莫属！' }
      ]
    },
    flavor: {
      label: '想吃口味',
      multi: true,
      options: [
        { id: 'spicy_lover', icon: '🌶️', shortLabel: '无辣不欢', boostTags: ['zesty', 'wok'], flavorRule: 'spicy', flavorNote: '带劲的香辣鲜辣瞬间激活味蕾', praise: '爱吃辣的人往往性格爽利、活得热气腾腾，绝不委屈自己的喜好！' },
        { id: 'no_spicy', icon: '🥛', shortLabel: '完全不吃辣', boostTags: ['soft', 'savory', 'light'], flavorRule: 'non_spicy', flavorNote: '温和醇鲜不刺激，吃出食材本身的鲜甜', praise: '懂得欣赏食材本味的人，味觉细腻又有定力！' },
        { id: 'sour_zesty', icon: '🍋', shortLabel: '酸爽开胃', boostTags: ['zesty', 'fresh', 'broth'], flavorKeyword: '酸|番茄|冬阴功|柠檬|醋|泡椒', flavorNote: '恰到好处的酸香一秒打开胃口' },
        { id: 'rich_gravy', icon: '🍛', shortLabel: '浓汁拌饭', boostTags: ['rice', 'savory', 'claypot'], flavorKeyword: '卤|焖|咖喱|汁|盖|烩|红烧|酱', flavorNote: '浓稠酱汁裹满每一粒米饭' },
        { id: 'sesame_lover', icon: '🥜', shortLabel: '麻酱浓香', boostTags: ['noodle', 'street'], flavorKeyword: '麻酱|芝麻|热干面|担担|涮|麻辣烫', flavorNote: '醇厚黏糊的麻酱香气挂满食材' },
        { id: 'garlic_wok', icon: '🧄', shortLabel: '蒜香锅气', boostTags: ['wok', 'claypot', 'street'], flavorKeyword: '蒜|炒|啫|油泼|锅气|干锅|烤', flavorNote: '猛火爆香的蒜香与锅气扑面而来' },
        { id: 'umami_soup', icon: '🍲', shortLabel: '鲜美热汤', boostTags: ['broth', 'warm'], flavorKeyword: '汤|原汤|鸡汤|鱼|骨汤|云吞|米线|河粉|粥|炖', flavorNote: '鲜醇顺口的热汤从头暖到脚' },
        { id: 'crispy_bite', icon: '🥟', shortLabel: '酥脆焦香', boostTags: ['crispy', 'street'], flavorKeyword: '脆|酥|炸|锅巴|生煎|锅贴|烤|猪排|帕尼尼', flavorNote: '咬下去咔滋作响的焦脆边缘太解压了' },
        { id: 'chewy_qq', icon: '🍡', shortLabel: '糯叽叽弹牙', boostTags: ['soft', 'noodle', 'street'], flavorKeyword: '糯|年糕|红薯粉|土豆粉|宽粉|圆子|猪脚|牛筋|粿|糍粑', flavorNote: '软糯Q弹的口感越嚼越上头' },
        { id: 'sweet_savory', icon: '🍯', shortLabel: '甜咸交织', boostTags: ['savory', 'rice'], flavorKeyword: '糖醋|照烧|蜜汁|叉烧|葱油|寿喜|蒲烧|锅包肉|甜', flavorNote: '温柔治愈的甜咸口让人心情大好' }
      ]
    },
    allergens: {
      label: '过敏与忌口（严格排除）',
      multi: true,
      isExclusion: true,
      options: [
        { id: 'seafood', icon: '🦐', shortLabel: '海鲜鱼虾过敏', excludeRegex: '虾|蟹|鱼|花甲|蛤蜊|扇贝|生蚝|鱿|蛏|螺|海鲜|刺身|三文鱼|金枪鱼|海蛎|瑶柱|干贝|鳗|鳝|鲅' },
        { id: 'peanut_nut', icon: '🥜', shortLabel: '花生坚果过敏', excludeRegex: '花生|麻酱|坚果|腰果|松仁|核桃|沙茶|燃面|担担|宫保|热干面' },
        { id: 'dairy', icon: '🧀', shortLabel: '牛奶芝士不耐', excludeRegex: '芝士|奶油|奶酪|黄油|双皮奶|奶昔|酸奶|牛乳|帕尼尼|披萨|提拉米苏' },
        { id: 'egg', icon: '🥚', shortLabel: '鸡蛋过敏', excludeRegex: '蛋|滑蛋|煎蛋|卤蛋|炸蛋|皮蛋|温泉蛋|太阳蛋|欧姆蛋|西多士|班尼迪克' },
        { id: 'gluten', icon: '🌾', shortLabel: '小麦面食过敏', excludeRegex: '面条|拉面|手擀面|小面|拌面|竹升面|扯面|燃面|煨面|凉面|烩面|拌川|乌冬|意面|泡面|方便面|烤冷面|水饺|蒸饺|煎包|生煎|小笼|抄手|馄饨|锅贴|盒子|肉夹馍|煎饼|灌饼|夹馍|帕尼尼|贝果|三明治|卷饼|披萨|烤馕|吐司|面包|烧饼|油条|麻花|皮带面' },
        { id: 'soy', icon: '🫘', shortLabel: '豆制品过敏', excludeRegex: '豆腐|豆花|豆皮|腐竹|千张|响铃卷|豆浆|豆奶|豆干|毛豆|枝竹|油豆皮' },
        { id: 'no_beef_lamb', icon: '🐄', shortLabel: '不吃牛羊肉', excludeRegex: '牛|羊|肥牛|毛肚|吊龙|五花趾' },
        { id: 'no_pork', icon: '🐖', shortLabel: '不吃猪肉', excludeRegex: '猪|肉燥|卤肉|五花|排骨|叉烧|培根|午餐肉|腊肠|腊肉|腊味|火腿|生煎|小笼|抄手|狮子头|扣肉|锅包肉|肥肠|猪肚|肉夹馍|大肉|酥肉|肉沫|肉丝|肉丸|肉饼|门钉|大排' },
        { id: 'no_offal', icon: '🍲', shortLabel: '不吃内脏血旺', excludeRegex: '肥肠|大肠|猪肝|猪肚|毛肚|鸭肠|鸭血|血肠|郡肝|牛杂' },
        { id: 'no_cilantro', icon: '🌿', shortLabel: '不吃香菜折耳根', reminderOnly: '下单记得顺手备注：不要香菜 / 折耳根 / 葱花！' }
      ]
    }
  },

  surprises: [
    '今日小彩蛋：如果店里有煎蛋或卤豆干，顺手加一份，第一口咬下去会有双倍满足感。',
    '今日小彩蛋：吃饭前先喝两口温水或热汤，今天接下来的节奏会出奇顺畅。',
    '今日小彩蛋：选平时列表里排第二或第三的那家店，今天很容易挖到隐藏宝藏。',
    '今日小彩蛋：放下工作消息专心吃前五口，你会发现今天这道菜比想象中还要香。',
    '今日小彩蛋：配一瓶冰镇气泡水、酸梅汤或无糖茶，解腻清口直接封神。',
    '今日小彩蛋：今天你的挑食直觉很准，第一眼看着顺眼的那家闭眼点不踩雷。',
    '今日小彩蛋：吃到七八分饱刚刚好，留一点轻松感给接下来的好心情。',
    '今日小彩蛋：如果能选微辣或加点醋，层次感会立马亮起来！'
  ],

  categories: [
    // =====================================================
    // 1. 米粉米线（18 道）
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
        mirror: '你平时挺能扛事，不太爱把累挂在嘴边；到了饭点不想嚼费劲的干硬食物，一碗酸香鲜醇的热粉滑进胃里，紧绷感立马松下来一半。',
        hiddenTrait: '小默契：你选吃的不光看饱不饱，很在意“顺口和汤头”——懂喝汤的人生活质感都不会差。'
      },
      dishes: [
        { id: 'rn-1', shortName: '番茄肥牛米线', name: '浓汤番茄肥牛米线', subtitle: '鲜熬番茄红汤，肥牛卷吸满酸甜汤汁', prepTime: '8分钟', spice: '不辣', tags: ['酸甜开胃', '汤好喝'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '加一份响铃卷泡进番茄汤3秒捞起最绝。' },
        { id: 'rn-2', shortName: '牛肉米粉', name: '原汤大片牛肉米粉', subtitle: '牛骨清亮原汤，厚切牛腱配青蒜香菜', prepTime: '8分钟', spice: '微辣可选', tags: ['原汤鲜醇', '扎实肉片'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '放一勺糊辣椒面和酸豆角更提味。' },
        { id: 'rn-3', shortName: '螺蛳粉', name: '柳州炸蛋螺蛳粉', subtitle: '酸笋螺蛳汤底，配吸满红汤的酥脆虎皮炸蛋', prepTime: '10分钟', spice: '中辣', tags: ['必加炸蛋', '酸辣过瘾'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '炸蛋浸透汤汁咬下去是灵魂，顺手备瓶冰豆奶。' },
        { id: 'rn-4', shortName: '过桥米线', name: '云南菌香过桥米线', subtitle: '滚烫鸡汤现烫嫩肉片、鹌鹑蛋与鲜菌蔬', prepTime: '11分钟', spice: '不辣', tags: ['鸡汤鲜甜', '配料丰富'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself', 'weekend-hangout'], pairing: '趁汤最烫时先把生肉片和鹌鹑蛋滑进去。' },
        { id: 'rn-5', shortName: '酸菜鱼米线', name: '金汤酸菜鱼片米线', subtitle: '无刺嫩黑鱼片配老坛酸菜金汤，脆豆芽垫底', prepTime: '10分钟', spice: '微辣', tags: ['嫩滑无刺', '酸爽金汤'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself', 'light-healthy'], pairing: '加份金针菇或腐竹吸满金汤。' },
        { id: 'rn-6', shortName: '花溪牛肉粉', name: '贵州花溪牛肉粉', subtitle: '花椒清香牛骨汤，卤牛肉丁配泡莲花白', prepTime: '8分钟', spice: '微辣', tags: ['清爽鲜麻', '百吃不腻'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '脆爽泡酸萝卜丁一定要多加一勺。' },
        { id: 'rn-7', shortName: '桂林米粉', name: '桂林脆皮锅烧卤菜粉', subtitle: '浓香卤水干拌，配酥脆锅烧肉、酸笋与花生米', prepTime: '6分钟', spice: '微辣', tags: ['浓香干拌', '脆皮锅烧'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '干拌吃到最后留几口倒骨头清汤进去喝。' },
        { id: 'rn-8', shortName: '花甲粉', name: '锡纸蒜蓉花甲米线', subtitle: '肥美花甲配蒜蓉粉丝金针菇同煮，鲜甜微辣', prepTime: '11分钟', spice: '微辣', tags: ['蒜香海鲜', '热乎烫嘴'], scenarios: ['after-school', 'late-night', 'rainy-day', 'weekend-hangout'], pairing: '锡纸碗底吸饱海鲜蒜汁的细粉最香。' },
        { id: 'rn-9', shortName: '酸辣粉', name: '手工酸辣红薯粉', subtitle: '陈醋红油配花生碎杂酱，红薯粉软糯弹牙', prepTime: '7分钟', spice: '中辣', tags: ['酸辣开胃', '糯韧劲道'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '还饿的话配个酥皮肉夹馍刚刚好。' },
        { id: 'rn-10', shortName: '鸡汤米线', name: '菌菇土鸡汤米线', subtitle: '慢炖清鸡汤配手撕鸡丝与鲜菌菇，温和清甜', prepTime: '9分钟', spice: '不辣', tags: ['温和养胃', '清爽不腻'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '加个卤蛋，吃得干净舒服没负担。' },
        { id: 'rn-11', shortName: '江西炒米粉', name: '江西猛火牛肉炒米粉', subtitle: '韧劲江西米粉大火爆炒，牛肉嫩滑配青菜豆芽辣香四溢', prepTime: '9分钟', spice: '中辣', tags: ['锅气十足', '香辣干爽'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一盅瓦罐肉饼汤是江西米粉绝配。' },
        { id: 'rn-12', shortName: '泡椒猪肝米线', name: '川味泡椒嫩猪肝米线', subtitle: '现炒大片滑嫩猪肝毫无腥气，泡椒酸辣汤头巨开胃', prepTime: '9分钟', spice: '中辣', tags: ['酸辣醒神', '猪肝嫩滑'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'late-night'], pairing: '加一份脆生菜烫在酸辣泡椒汤里超爽口。' },
        { id: 'rn-13', shortName: '番茄滑肉米线', name: '浓汤番茄手工滑肉米线', subtitle: '红薯粉薄芡包裹嫩里脊肉片，久煮不老吸满番茄浓汤', prepTime: '9分钟', spice: '不辣', tags: ['肉片滑嫩', '老少皆宜'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy'], pairing: '滑肉裹着番茄浓汁一口一片超满足。' },
        { id: 'rn-14', shortName: '砂锅土豆粉', name: '老式砂锅丸子土豆粉', subtitle: 'Q弹滚圆土豆粉配海带丝、鹌鹑蛋与牛肉丸，浓汤滚烫', prepTime: '10分钟', spice: '微辣', tags: ['糯弹爽滑', '放学回忆杀'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '配个热乎芝麻烧饼蘸砂锅汤吃绝了。' },
        { id: 'rn-15', shortName: '豆花肥肠米线', name: '绵密豆花卤肥肠米线', subtitle: '软糯入味卤肥肠配一抿即化的嫩豆花，红油鲜香', prepTime: '10分钟', spice: '中辣', tags: ['豆花嫩滑', '重口宝藏'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '一勺嫩豆花配一口米线，绵密和爽滑撞个满怀。' },
        { id: 'rn-16', shortName: '酸汤肥牛米线', name: '金汤酸辣肥牛米线', subtitle: '海南黄灯笼椒熬出金黄酸汤，肥牛卷配金针菇酸爽带劲', prepTime: '9分钟', spice: '中辣', tags: ['金汤酸辣', '醒神开胃'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '配一杯冰柠檬水边嗦边解辣。' },
        { id: 'rn-17', shortName: '牛丸粿条汤', name: '潮汕手打牛丸粿条汤', subtitle: '弹牙爆汁手打牛肉丸配清甜牛骨汤与爽滑沙河粿条', prepTime: '7分钟', spice: '不辣', tags: ['牛丸爆汁', '炸蒜提香'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'light-healthy', 'rainy-day'], pairing: '牛肉丸蘸一点沙茶酱吃更地道。' },
        { id: 'rn-18', shortName: '鸡丝凉米线', name: '云南酸甜麻辣鸡丝凉米线', subtitle: '手撕鸡胸丝配黄瓜丝、脆花生碎与酸甜红油卤汁凉拌', prepTime: '6分钟', spice: '微辣', tags: ['清爽开胃', '利落干拌'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '闷热没胃口时一碗下去瞬间清爽。' }
      ]
    },

    // =====================================================
    // 2. 面条铺子（18 道）
    // =====================================================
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
        mirror: '你做事情偏爱干脆利落，吃饭也一样。一碗热腾腾、根根挂满酱汁或浸在醇汤里的好面，最对你的脾气。',
        hiddenTrait: '小默契：你心里对“好不好吃”很有主见，拌面一定要拌到每根面条颜色均匀才肯下嘴。'
      },
      dishes: [
        { id: 'nd-1', shortName: '葱油拌面', name: '老上海葱油开洋拌面', subtitle: '慢熬焦香葱油拌细面，甜咸适口配虾米', prepTime: '7分钟', spice: '不辣', tags: ['葱香浓郁', '利落干拌'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '加一块现炸大排和煎蛋就是顶配。' },
        { id: 'nd-2', shortName: '红烧牛肉面', name: '红烧半筋半肉牛肉面', subtitle: '软糯牛筋配入味牛腱，浓醇红烧原汤', prepTime: '9分钟', spice: '微辣', tags: ['大块牛肉', '浓汤管饱'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself', 'weekend-hangout'], pairing: '夹一筷子酸菜放进牛肉汤里更提鲜。' },
        { id: 'nd-3', shortName: '重庆小面', name: '重庆豌杂小面', subtitle: '绵密耙豌豆配鲜炒杂酱，椒麻红油裹碱水面', prepTime: '7分钟', spice: '中辣', tags: ['豌豆绵密', '麻辣鲜香'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '点“干溜微辣”再加个煎蛋最懂行。' },
        { id: 'nd-4', shortName: '西红柿鸡蛋面', name: '番茄滑蛋手擀面', subtitle: '沙瓤番茄浓汁配蓬松炒蛋，手擀面筋道', prepTime: '8分钟', spice: '不辣', tags: ['家常踏实', '酸甜浓汁'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '选宽面条最能挂住番茄鸡蛋卤。' },
        { id: 'nd-5', shortName: '鲜虾云吞面', name: '港式鲜虾云吞竹升面', subtitle: '整颗虾仁云吞配大地鱼清汤与弹牙细面', prepTime: '8分钟', spice: '不辣', tags: ['虾肉弹牙', '清鲜利落'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'light-healthy', 'treat-yourself'], pairing: '云吞蘸一点点红醋更能吊出鲜甜。' },
        { id: 'nd-6', shortName: '油泼面', name: '陕西油泼辣子扯面', subtitle: '热油现泼秦椒蒜末，宽厚手工扯面配脆豆芽', prepTime: '8分钟', spice: '微辣', tags: ['油泼蒜香', '宽面过瘾'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '趁热赶紧拌开，配冰镇汽水超爽。' },
        { id: 'nd-7', shortName: '宜宾燃面', name: '宜宾芽菜花生燃面', subtitle: '油亮干拌，芽菜花生碎配肉末香脆麻辣', prepTime: '7分钟', spice: '中辣', tags: ['芽菜脆香', '干香够味'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一碗店里的清淡豌豆尖面汤解腻。' },
        { id: 'nd-8', shortName: '苏式焖肉面', name: '苏式枫镇大肉汤面', subtitle: '入口即化五花焖肉配清醇骨汤与细面', prepTime: '8分钟', spice: '不辣', tags: ['焖肉即化', '清醇鲜汤'], scenarios: ['quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '先把焖肉埋进热面底下焖十秒最香。' },
        { id: 'nd-9', shortName: '鸡丝凉面', name: '麻酱鸡丝凉面', subtitle: '二八麻酱配鸡胸丝与黄瓜丝，蒜水陈醋调味', prepTime: '6分钟', spice: '微辣可选', tags: ['麻酱浓香', '出餐飞快'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '淋半勺现炸辣椒油香气翻倍。' },
        { id: 'nd-10', shortName: '黄鱼面', name: '雪菜黄鱼煨面', subtitle: '奶白鱼汤配去骨嫩黄鱼片，雪里蕻提鲜', prepTime: '12分钟', spice: '不辣', tags: ['奶白鱼汤', '鲜美暖胃'], scenarios: ['rainy-day', 'late-night', 'treat-yourself', 'weekend-hangout'], pairing: '吃面之前先喝两勺滚烫奶白鱼汤。' },
        { id: 'nd-11', shortName: '炸酱面', name: '老北京小碗干炸酱面', subtitle: '五花肉丁慢熬浓香干黄酱，配黄瓜丝心里美萝卜丝菜码', prepTime: '8分钟', spice: '不辣', tags: ['酱香浓郁', '脆爽菜码'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '锅挑热面拌脆菜码，越嚼越香。' },
        { id: 'nd-12', shortName: '兰州牛肉面', name: '兰州清汤大片牛肉拉面', subtitle: '一清二白三红四绿，清亮牛骨汤配白萝卜片与红油辣子', prepTime: '6分钟', spice: '微辣可选', tags: ['清亮牛汤', '粗细任选'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart', 'late-night'], pairing: '选“二细”或“韭叶”加一份卤牛肉和茶叶蛋。' },
        { id: 'nd-13', shortName: '武汉热干面', name: '浓醇芝麻酱武汉热干面', subtitle: '碱水面根根裹满浓稠黑芝麻酱，配酸豆角与脆萝卜丁', prepTime: '5分钟', spice: '微辣可选', tags: ['麻酱挂面', '极速管饱'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '一定要配一杯冰米酒或热豆浆边吃边润口。' },
        { id: 'nd-14', shortName: '担担面', name: '成都脆臊担担面', subtitle: '炒得酥香的猪肉脆臊配冬菜芽菜、芝麻红油拌细面', prepTime: '7分钟', spice: '中辣', tags: ['脆臊浓香', '麻辣入味'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '把碗底的肉臊红油彻底翻上来拌匀。' },
        { id: 'nd-15', shortName: '大排面', name: '现炸酥软红烧大排面', subtitle: '捶松带骨大猪排先炸后卤，铺在酱油清汤阳春面上', prepTime: '9分钟', spice: '不辣', tags: ['大块猪排', '江南经典'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '大排淋一点点辣酱油味道一绝。' },
        { id: 'nd-16', shortName: '羊肉烩面', name: '河南浓白汤滋补羊肉烩面', subtitle: '羊骨熬出浓白鲜汤，手扯宽烩面配羊肉片、千张丝与鹌鹑蛋', prepTime: '10分钟', spice: '不辣', tags: ['浓白羊汤', '寒天救星'], scenarios: ['after-school', 'rainy-day', 'late-night', 'treat-yourself'], pairing: '放一勺羊油辣椒配两瓣糖蒜，浑身冒暖汗。' },
        { id: 'nd-17', shortName: '杭州拌川', name: '杭帮虾仁肉丝腰花拌川', subtitle: '生面下锅猛火同炒浇头与豆芽韭菜，酱香锅气扑鼻', prepTime: '9分钟', spice: '不辣', tags: ['猛火炒拌', '鲜嫩浇头'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '加两个油渣或者荷包蛋进锅同炒更香。' },
        { id: 'nd-18', shortName: '沙茶面', name: '厦门浓汤海鲜沙茶面', subtitle: '花生虾米熬制微甜醇厚沙茶汤，自选鲜鱿、大虾与豆腐泡', prepTime: '8分钟', spice: '微辣', tags: ['浓郁沙茶', '吸汁豆泡'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '豆腐泡吸满沙茶汤一口爆汁。' }
      ]
    },

    // =====================================================
    // 3. 卤肉烩饭（17 道）
    // =====================================================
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
        mirror: '你是个看重实在感的人，累了饿了的时候最讨厌踩雷。炖得软烂入味的肉和浓汁盖在热米饭上，每一口都是稳稳的满足。',
        hiddenTrait: '小默契：对米饭颗粒感和卤汁比例很挑剔，最懂“多浇一勺肉汁”的快乐。'
      },
      dishes: [
        { id: 'br-1', shortName: '卤肉饭', name: '台式古早味卤肉饭', subtitle: '手切五花肉丁慢卤出胶质，配卤蛋与黄萝卜片', prepTime: '5分钟', spice: '不辣', tags: ['胶质浓香', '拌饭一流'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '把卤蛋压碎和肉燥卤汁一起拌匀大口吃。' },
        { id: 'br-2', shortName: '黄焖鸡米饭', name: '招牌黄焖鸡米饭', subtitle: '带骨嫩鸡腿肉炖土豆香菇，汤汁浓稠下饭', prepTime: '11分钟', spice: '微辣', tags: ['浓汁泡饭', '放学常客'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '加一份宽粉或金针菇吸汤汁很绝。' },
        { id: 'br-3', shortName: '烧鸭叉烧饭', name: '广式蜜汁叉烧拼烧鸭饭', subtitle: '焦香蜜汁叉烧配脆皮烧鸭，淋甜豉油与酸梅酱', prepTime: '6分钟', spice: '不辣', tags: ['双拼过瘾', '皮脆肉香'], scenarios: ['after-school', 'quick-lunch', 'treat-yourself', 'weekend-hangout'], pairing: '烧鸭蘸酸梅酱解腻，米饭淋点烧腊豉油。' },
        { id: 'br-4', shortName: '猪脚饭', name: '隆江招牌猪脚饭', subtitle: '软糯脱骨卤猪肘，配酸菜、卤蛋与卤豆干', prepTime: '5分钟', spice: '不辣', tags: ['软糯脱骨', '性价比王'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '蘸那碟蒜蓉白醋辣椒水一点都不腻。' },
        { id: 'br-5', shortName: '萝卜牛腩饭', name: '柱侯萝卜焖牛腩饭', subtitle: '牛腩慢焖酥软，白萝卜吸饱浓醇肉汁', prepTime: '8分钟', spice: '不辣', tags: ['酥烂入味', '港式经典'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself'], pairing: '配一杯少冰冻柠茶清爽解腻。' },
        { id: 'br-6', shortName: '咖喱猪排饭', name: '厚切炸猪排咖喱蛋包饭', subtitle: '现炸酥脆猪排配温和醇厚咖喱与嫩滑蛋皮', prepTime: '11分钟', spice: '不辣', tags: ['外酥里嫩', '浓郁咖喱'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '留两块猪排不沾咖喱单吃咔滋脆。' },
        { id: 'br-7', shortName: '日式肥牛饭', name: '温泉蛋洋葱肥牛饭', subtitle: '甜咸寿喜风味肥牛铺满米饭，中间卧流心温泉蛋', prepTime: '6分钟', spice: '不辣', tags: ['蛋液裹饭', '出餐极快'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '戳破温泉蛋裹着肥牛和红姜丝一起吃。' },
        { id: 'br-8', shortName: '照烧鸡腿饭', name: '照烧无骨鸡腿饭', subtitle: '整块去骨煎鸡腿淋甜醇照烧汁，配西兰花', prepTime: '8分钟', spice: '不辣', tags: ['去骨嫩肉', '稳妥不踩雷'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '微焦鸡皮配照烧汁拌饭最香。' },
        { id: 'br-9', shortName: '滑蛋牛肉饭', name: '黑椒滑蛋牛肉饭', subtitle: '嫩滑牛肉片配半熟炒滑蛋，淋黑胡椒洋葱汁', prepTime: '9分钟', spice: '微辣', tags: ['嫩滑浓香', '茶餐厅常客'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '滑蛋混进米饭里顺滑浓香。' },
        { id: 'br-10', shortName: '土豆牛腩饭', name: '浓汁土豆炖牛腩盖饭', subtitle: '炖到起沙的绵密土豆块配软烂牛腩，浓油酱汁裹饭', prepTime: '8分钟', spice: '不辣', tags: ['土豆起沙', '家常硬菜'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '把起沙的土豆压碎拌进热饭里香绝了。' },
        { id: 'br-11', shortName: '狮子头菜饭', name: '淮扬红烧狮子头配上海菜饭', subtitle: '松软多汁大肉圆配咸肉青菜焖出的油润菜饭', prepTime: '7分钟', spice: '不辣', tags: ['松软肉圆', '咸香菜饭'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy'], pairing: '菜饭本身就有咸鲜味，浇勺红烧汁更绝。' },
        { id: 'br-12', shortName: '豉油鸡腿饭', name: '广式玫瑰豉油皇大鸡腿饭', subtitle: '皮爽肉滑整只卤水豉油鸡腿，配姜葱蓉与油菜心', prepTime: '5分钟', spice: '不辣', tags: ['皮滑肉嫩', '姜葱提香'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '一大勺姜葱蓉铺在鸡腿肉上同吃灵魂升华。' },
        { id: 'br-13', shortName: '梅菜扣肉饭', name: '客家梅干菜扣肉盖饭', subtitle: '五花肉蒸透走油入口即化，咸甜梅干菜吸饱肉香', prepTime: '7分钟', spice: '不辣', tags: ['入口即化', '梅菜下饭'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '光是底下的梅干菜就能拌光整碗白米饭。' },
        { id: 'br-14', shortName: '番茄牛腩饭', name: '鲜茄慢炖牛腩烩饭', subtitle: '整颗番茄熬化成浓郁酸甜红汁，牛腩酥烂不塞牙', prepTime: '8分钟', spice: '不辣', tags: ['酸甜浓汁', '开胃神器'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '汤汁多留一点当盖浇汤饭吃超爽。' },
        { id: 'br-15', shortName: '台式排骨饭', name: '古早味椒盐黑椒大排便当', subtitle: '先卤后炸锁汁大猪排，配卤肉燥饭、酸菜与半颗卤蛋', prepTime: '7分钟', spice: '不辣', tags: ['古早便当', '扎实管饱'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'weekend-hangout'], pairing: '既有脆香排骨又有卤肉燥拌饭，双重快乐。' },
        { id: 'br-16', shortName: '香菇滑鸡饭', name: '鲍汁花菇嫩滑鸡腿饭', subtitle: '厚肉花菇吸满鲜美鲍汁，无骨鸡腿肉滑嫩弹牙', prepTime: '8分钟', spice: '不辣', tags: ['温和鲜醇', '不油不辣'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'rainy-day'], pairing: '配一盅清淡例汤吃得格外舒服。' },
        { id: 'br-17', shortName: '卤肥肠饭', name: '老卤肥肠拼卤肉双拼饭', subtitle: '处理得干干净净的软糯卤大肠，拼五花肉燥与卤豆腐', prepTime: '6分钟', spice: '微辣可选', tags: ['糯香入味', '老饕最爱'], scenarios: ['after-school', 'late-night', 'treat-yourself', 'weekend-hangout'], pairing: '加一点辣椒圈和酸菜解腻提香。' }
      ]
    },

    // =====================================================
    // 4. 煲仔砂锅（15 道）
    // =====================================================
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
        mirror: '你懂得“好东西值得稍微等一下”。陶锅把热气锁得严严实实，吃到见底还烫嘴的温度，最能把疲惫一扫而空。',
        hiddenTrait: '小默契：吃煲仔饭最大的乐趣是用勺子沿着锅边把整片金黄锅巴完整铲下来。'
      },
      dishes: [
        { id: 'cp-1', shortName: '腊味煲仔饭', name: '广式腊味双拼煲仔饭', subtitle: '腊肠腊肉油脂渗进丝苗米，锅底结出金黄脆锅巴', prepTime: '14分钟', spice: '不辣', tags: ['金黄锅巴', '腊味焦香'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '淋甜豉油后盖盖子闷30秒再拌，锅巴最脆。' },
        { id: 'cp-2', shortName: '窝蛋牛肉煲仔饭', name: '窝蛋嫩牛肉煲仔饭', subtitle: '陈皮腌牛肉配生窝蛋，趁砂锅滚烫拌匀', prepTime: '14分钟', spice: '不辣', tags: ['生蛋裹饭', '鲜嫩焦香'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '撒葱花趁热把窝蛋搅进牛肉和米饭里。' },
        { id: 'cp-3', shortName: '肥牛粉丝煲', name: '金针菇肥牛粉丝砂锅', subtitle: '微辣骨汤煮肥牛、冻豆腐、响铃卷与龙口粉丝', prepTime: '10分钟', spice: '微辣', tags: ['咕嘟冒热气', '配菜丰富'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '单吃粉丝就够饱，胃口好再配小碗米饭。' },
        { id: 'cp-4', shortName: '鲜虾粉丝煲', name: '蒜蓉开背虾粉丝煲', subtitle: '金银蒜蓉爆香大虾仁，底下粉丝吸透虾油鲜汁', prepTime: '13分钟', spice: '不辣', tags: ['蒜香海鲜', '粉丝入味'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '垫底的蒜香粉丝往往比虾还先被挑光。' },
        { id: 'cp-5', shortName: '啫啫鸡煲', name: '广式啫啫滑鸡煲', subtitle: '红葱头整蒜砂锅猛火生啫，鸡肉嫩滑焦香', prepTime: '13分钟', spice: '微辣可选', tags: ['滋滋锅气', '酱香下饭'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '砂锅端上桌还在响，配白米饭特别香。' },
        { id: 'cp-6', shortName: '海鲜豆腐汤饭', name: '韩式海鲜嫩豆腐汤锅饭', subtitle: '蛤蜊鲜虾微辣汤底，嫩豆腐一舀即化配米饭', prepTime: '11分钟', spice: '微辣', tags: ['热辣鲜爽', '暖身不腻'], scenarios: ['after-school', 'rainy-day', 'late-night', 'light-healthy'], pairing: '一勺嫩豆腐汤配一口米饭超暖身。' },
        { id: 'cp-7', shortName: '砂锅丸子煲', name: '小酥肉白菜丸子砂锅', subtitle: '小酥肉浸软在白胡椒浓汤里，配手打肉丸与甜白菜', prepTime: '10分钟', spice: '不辣', tags: ['白胡椒暖汤', '家常舒服'], scenarios: ['after-school', 'rainy-day', 'budget-smart', 'late-night'], pairing: '天凉喝碗白胡椒肉丸汤特别暖胃。' },
        { id: 'cp-8', shortName: '鱼香茄子煲', name: '咸鱼鸡粒肉沫茄子煲配饭', subtitle: '紫皮茄子煲到软糯绵密吸饱肉香酱汁，滚烫拌饭神器', prepTime: '12分钟', spice: '微辣', tags: ['软糯入味', '拌饭一绝'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'budget-smart'], pairing: '小心烫嘴，挖一勺软烂茄子铺在米饭上绝配。' },
        { id: 'cp-9', shortName: '酸菜白肉煲', name: '东北酸菜五花白肉粉丝砂锅', subtitle: '爽脆酸菜中和薄切五花肉油脂，晶莹宽粉吸满酸香骨汤', prepTime: '11分钟', spice: '不辣', tags: ['酸爽解腻', '热汤宽粉'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '白肉蘸一点蒜泥酱油吃香而不腻。' },
        { id: 'cp-10', shortName: '玉米排骨煲', name: '砂锅甜玉米胡萝卜炖排骨套餐', subtitle: '水果玉米与排骨慢煨出清甜浓汤，配米饭清爽暖人', prepTime: '10分钟', spice: '不辣', tags: ['清甜滋润', '温和不燥'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy'], pairing: '先喝清甜玉米汤再啃软烂排骨。' },
        { id: 'cp-11', shortName: '豉汁排骨煲仔饭', name: '豉汁蒸排骨拼腊肠煲仔饭', subtitle: '蒜香豆豉排骨嫩滑脱骨，肉汁渗进焦香锅巴米饭', prepTime: '15分钟', spice: '不辣', tags: ['豉香排骨', '双拼满足'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '排骨肉汁混着甜豉油拌锅巴巨香。' },
        { id: 'cp-12', shortName: '牛腩腐竹煲', name: '广式柱侯牛腩枝竹砂锅煲', subtitle: '炸腐竹吸饱浓郁牛腩原汁，配生菜垫底越煮越香', prepTime: '12分钟', spice: '不辣', tags: ['腐竹吸汁', '醇厚浓香'], scenarios: ['after-school', 'rainy-day', 'treat-yourself', 'weekend-hangout'], pairing: '吸满牛腩汁的枝竹腐竹是整锅精华。' },
        { id: 'cp-13', shortName: '番茄牛尾煲', name: '浓汤番茄土豆炖牛尾砂锅', subtitle: '胶质满满的牛尾骨肉配绵软土豆与浓稠鲜番茄汤', prepTime: '13分钟', spice: '不辣', tags: ['满满胶质', '酸甜浓醇'], scenarios: ['rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '番茄浓汤泡半碗米饭连汤带肉吃光光。' },
        { id: 'cp-14', shortName: '日本豆腐煲', name: '海鲜菌菇玉子日本豆腐煲', subtitle: '外皮微焦内里嫩如布丁的鸡蛋豆腐，配鲜虾蟹柳菌菇浓汁', prepTime: '11分钟', spice: '不辣', tags: ['嫩滑如布丁', '鲜甜浓汁'], scenarios: ['after-school', 'rainy-day', 'light-healthy', 'weekend-hangout'], pairing: '嫩滑玉子豆腐拌白米饭老人小孩都爱。' },
        { id: 'cp-15', shortName: '鸭血豆腐煲', name: '川味麻辣鸭血嫩豆腐砂锅', subtitle: '滑嫩无孔鸭血配卤水豆腐同煮，麻辣鲜烫巨下饭', prepTime: '10分钟', spice: '中辣', tags: ['麻辣滚烫', '开胃下饭'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '撒一把翠绿蒜苗趁滚烫拌饭吃超爽。' }
      ]
    },

    // =====================================================
    // 5. 现炒盖码（16 道）
    // =====================================================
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
        mirror: '你今天需要一点直接、鲜活的烟火气。刚出锅还冒着热气的现炒浇头连菜带汁往热米饭上一盖，拌匀大口吃痛快又解压。',
        hiddenTrait: '小默契：路过厨房明档听到铁勺碰铁锅的声音，就知道今天这顿稳了。'
      },
      dishes: [
        { id: 'sf-1', shortName: '辣椒炒肉饭', name: '湘式辣椒炒肉盖码饭', subtitle: '螺丝椒干煸出虎皮，配土猪肉片大火快炒', prepTime: '8分钟', spice: '中辣', tags: ['猛火现炒', '巨下饭'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '豆豉肉汁拌进米饭里不知不觉就见底。' },
        { id: 'sf-2', shortName: '鱼香肉丝饭', name: '川味鱼香肉丝盖饭', subtitle: '酸甜微辣口，笋丝木耳脆爽配滑嫩里脊丝', prepTime: '8分钟', spice: '微辣', tags: ['酸甜微辣', '经典不出错'], scenarios: ['after-school', 'quick-lunch', 'budget-smart'], pairing: '加个焦边荷包蛋盖在饭顶更加分。' },
        { id: 'sf-3', shortName: '西红柿炒鸡蛋饭', name: '番茄炒蛋盖浇饭', subtitle: '蓬松大块炒鸡蛋裹满酸甜浓郁的番茄红汁', prepTime: '6分钟', spice: '不辣', tags: ['出餐最快', '家常治愈'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '番茄红汁拌饭永远是温柔的安全牌。' },
        { id: 'sf-4', shortName: '干炒牛河', name: '广式猛火干炒牛河', subtitle: '大片嫩牛肉配绿豆芽韭黄，河粉油润焦香', prepTime: '7分钟', spice: '不辣', tags: ['十足锅气', '焦香滑爽'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout'], pairing: '配一小碟广式蒜蓉辣椒酱提味。' },
        { id: 'sf-5', shortName: '小炒黄牛肉饭', name: '小炒黄牛肉拌饭', subtitle: '鲜切黄牛肉配小米辣芹菜香菜大火锁汁', prepTime: '9分钟', spice: '中辣', tags: ['鲜辣带劲', '肉嫩汁浓'], scenarios: ['after-school', 'quick-lunch', 'treat-yourself', 'weekend-hangout'], pairing: '整盘浇头直接倒进大碗饭里拌开最过瘾。' },
        { id: 'sf-6', shortName: '宫保鸡丁饭', name: '宫保鸡丁盖饭', subtitle: '嫩滑鸡腿丁配香脆花生米，甜酸微辣糊辣口', prepTime: '8分钟', spice: '微辣', tags: ['花生香脆', '甜辣适口'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'weekend-hangout'], pairing: '鸡丁嫩、花生脆，每一勺口感都很丰富。' },
        { id: 'sf-7', shortName: '荷包蛋炒肉饭', name: '农家一碗香盖饭', subtitle: '焦边荷包蛋切块回锅，和五花肉青红椒一起爆炒', prepTime: '8分钟', spice: '微辣', tags: ['煎蛋吸汁', '家常浓香'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '吸饱肉汤酱油香的煎蛋块比肉还抢手。' },
        { id: 'sf-8', shortName: '虾仁蛋炒饭', name: '鲜虾仁黄金蛋炒饭', subtitle: '米粒干爽分明裹满蛋香，配弹牙大虾仁与葱花', prepTime: '9分钟', spice: '不辣', tags: ['粒粒分明', '清爽鲜香'], scenarios: ['quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '配一碗紫菜蛋花汤顺口又舒服。' },
        { id: 'sf-9', shortName: '酸辣土豆丝饭', name: '酸辣脆土豆丝配肉沫盖饭', subtitle: '大火快炒脆爽土豆丝加上一勺酱香肉沫，开胃下饭双绝', prepTime: '6分钟', spice: '微辣', tags: ['爽脆开胃', '平价之光'], scenarios: ['after-school', 'quick-lunch', 'budget-smart'], pairing: '土豆丝的酸脆配米饭百吃不厌。' },
        { id: 'sf-10', shortName: '回锅肉盖饭', name: '川式蒜苗回锅肉盖浇饭', subtitle: '五花肉煸出灯盏窝肥而不腻，配郫县豆瓣与青蒜苗爆香', prepTime: '8分钟', spice: '微辣', tags: ['酱香油润', '川菜之魂'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '青蒜苗吸了五花肉脂香最下饭。' },
        { id: 'sf-11', shortName: '青椒肉丝饭', name: '薄皮青椒炒嫩肉丝盖饭', subtitle: '上浆滑嫩里脊肉丝配清香微辣薄皮青椒，鲜亮油润', prepTime: '7分钟', spice: '微辣', tags: ['清爽家常', '肉丝滑嫩'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'light-healthy'], pairing: '汤汁清亮不油腻，拌饭刚刚好。' },
        { id: 'sf-12', shortName: '星洲炒米粉', name: '港式咖喱星洲炒米粉', subtitle: '黄姜咖喱粉干炒细米粉，配虾仁、叉烧丝、鸡蛋丝与豆芽', prepTime: '8分钟', spice: '微辣', tags: ['咖喱焦香', '干爽松散'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout'], pairing: '配一杯冰镇港式奶茶或者柠檬茶绝搭。' },
        { id: 'sf-13', shortName: '地三鲜盖饭', name: '东北家常地三鲜盖浇饭', subtitle: '茄子、土豆、青椒过油锁香再裹满蒜香浓芡汁', prepTime: '8分钟', spice: '不辣', tags: ['浓芡拌饭', '素菜硬吃'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'rainy-day'], pairing: '虽然没有肉，但挂满蒜香酱汁比肉还下饭。' },
        { id: 'sf-14', shortName: '葱爆羊肉饭', name: '老北京大葱爆嫩羊肉盖饭', subtitle: '嫩羊腿肉片配大段甜白葱猛火快炒十秒出锅，葱香浓郁', prepTime: '8分钟', spice: '不辣', tags: ['葱香扑鼻', '暖身补气'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself'], pairing: '甜软的大葱段配嫩羊肉一口闷超香。' },
        { id: 'sf-15', shortName: '扬州炒饭', name: '什锦火腿虾仁扬州炒饭', subtitle: '虾仁、火腿丁、青豆玉米胡萝卜与鸡蛋同炒，色彩缤纷', prepTime: '8分钟', spice: '不辣', tags: ['配料丰富', '干香适口'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '每一勺都能挖到不同配料，配碗例汤刚好。' },
        { id: 'sf-16', shortName: '豉椒鲜鱿饭', name: '广式豉椒爆炒鲜鱿鱼盖饭', subtitle: '脆弹麦穗鱿鱼花配阳江豆豉与青红彩椒猛火快炒', prepTime: '9分钟', spice: '微辣', tags: ['脆弹海鲜', '豉香惹味'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '鱿鱼脆嫩不腥，豆豉青椒汁拌饭一流。' }
      ]
    },

    // =====================================================
    // 6. 饺子包点（14 道）
    // =====================================================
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
        mirror: '你今天不想吃太沉重油腻的大餐，但也不想糊弄。手工包的饺子、生煎或抄手有肉有菜有热汤，吃完胃里刚刚好八分饱。',
        hiddenTrait: '小默契：吃生煎和小笼包很有耐心，总会先轻轻咬开小口吹凉吸完鲜汤再吃。'
      },
      dishes: [
        { id: 'db-1', shortName: '生煎包', name: '脆底生煎包配牛肉粉丝汤', subtitle: '底部金黄酥脆撒满芝麻，里面一包鲜肉热汤', prepTime: '8分钟', spice: '不辣', tags: ['脆底爆汁', '配汤绝佳'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '四只生煎配一碗咖喱牛肉粉丝汤是黄金标配。' },
        { id: 'db-2', shortName: '红油抄手', name: '四川红油抄手', subtitle: '滑嫩薄皮包鲜肉馅，淋满熟油海椒与蒜水', prepTime: '7分钟', spice: '中辣', tags: ['皮滑馅大', '红油香浓'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一碗红糖冰粉或甜豆浆解辣刚好。' },
        { id: 'db-3', shortName: '玉米鲜虾水饺', name: '玉米鲜虾仁水饺', subtitle: '清甜水果玉米粒配整颗虾仁猪肉馅', prepTime: '9分钟', spice: '不辣', tags: ['清甜弹牙', '干净温和'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'rainy-day'], pairing: '蘸一点陈醋滴两滴香油最提鲜。' },
        { id: 'db-4', shortName: '三鲜锅贴', name: '冰花三鲜锅贴', subtitle: '底部带着金黄酥脆冰花，韭菜鸡蛋虾仁馅鲜香', prepTime: '10分钟', spice: '不辣', tags: ['咔滋脆底', '焦香四溢'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配碗温热小米粥或绿豆沙很舒服。' },
        { id: 'db-5', shortName: '蟹粉小笼包', name: '蟹粉鲜肉小笼包', subtitle: '薄透面皮裹着金黄蟹油与鲜肉汤汁，配姜丝醋', prepTime: '10分钟', spice: '不辣', tags: ['鲜甜汤包', '精致解馋'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '夹起轻轻蘸点姜丝镇江香醋再入口。' },
        { id: 'db-6', shortName: '鲜肉大馄饨', name: '紫菜虾皮荠菜大馄饨', subtitle: '清汤撒紫菜虾皮蛋皮丝，大个头荠菜鲜肉馄饨', prepTime: '7分钟', spice: '不辣', tags: ['清鲜落胃', '温和不腻'], scenarios: ['after-school', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '撒一丁点白胡椒粉，喝完胃里暖洋洋。' },
        { id: 'db-7', shortName: '牛肉水煎包', name: '焦香脆底牛肉大葱水煎包', subtitle: '两面煎得金黄焦脆的发面小包，牛肉大葱馅汁水丰盈', prepTime: '7分钟', spice: '不辣', tags: ['外脆内宣', '葱香牛肉'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '配一碗胡辣汤或者豆腐脑吃超扎实。' },
        { id: 'db-8', shortName: '酸汤水饺', name: '陕西红油陈醋酸汤水饺', subtitle: '滚烫水饺浸在香醋油泼辣子芝麻紫菜酸汤里，连饺带汤端上桌', prepTime: '8分钟', spice: '微辣', tags: ['酸香开胃', '暖身热汤'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '一口饺子一口酸辣红汤，冷天吃最痛快。' },
        { id: 'db-9', shortName: '烧卖叉烧包', name: '港式鲜虾烧卖拼蜜汁叉烧包', subtitle: '鱼籽鲜虾烧卖弹牙饱满，开口笑叉烧包松软香甜', prepTime: '8分钟', spice: '不辣', tags: ['港点双拼', '甜咸皆有'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'light-healthy'], pairing: '配一杯热港奶或普洱消食解腻。' },
        { id: 'db-10', shortName: '韭菜盒子', name: '现烙脆皮韭菜鸡蛋虾皮盒子', subtitle: '薄皮两面烙出金黄虎皮斑，里面塞满鲜嫩头刀韭菜炒蛋与粉丝', prepTime: '8分钟', spice: '不辣', tags: ['薄皮大馅', '现烙酥香'], scenarios: ['after-school', 'late-night', 'budget-smart'], pairing: '配一碗冰镇绿豆汤或者八宝粥绝配。' },
        { id: 'db-11', shortName: '鲅鱼水饺', name: '胶东手打鲜嫩鲅鱼水饺', subtitle: '去刺鲅鱼肉搅打上劲如白玉豆腐般细腻鲜甜，毫无腥味', prepTime: '10分钟', spice: '不辣', tags: ['海鲜鲜甜', '细腻滑嫩'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '蘸蒜泥香醋汁最能衬出鱼肉鲜美。' },
        { id: 'db-12', shortName: '牛肉蒸饺', name: '现蒸烫面灌汤牛肉蒸饺', subtitle: '半透明烫面皮锁住丰沛牛肉原汤，咬开鲜美不腻', prepTime: '9分钟', spice: '不辣', tags: ['烫面柔韧', '牛肉汤汁'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy'], pairing: '配一碗清淡蛋花汤刚刚好。' },
        { id: 'db-13', shortName: '小馄饨葱油饼', name: '鸡汁泡泡小馄饨配脆葱油饼', subtitle: '轻盈纱皮小馄饨飘在清鸡汤上，配现煎酥脆老上海葱油饼', prepTime: '6分钟', spice: '不辣', tags: ['一汤一脆', '轻巧舒服'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '一口酥脆葱油饼一口鲜美小馄饨汤。' },
        { id: 'db-14', shortName: '小笼包酸辣汤', name: '鲜肉小笼包配胡椒酸辣汤', subtitle: '一笼热气腾腾爆汁鲜肉小笼，配木耳豆腐丝酸辣开胃浓汤', prepTime: '9分钟', spice: '微辣', tags: ['经典拍档', '开胃暖身'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'budget-smart'], pairing: '酸辣汤解掉了肉包所有的腻感。' }
      ]
    },

    // =====================================================
    // 7. 轻食三明治（15 道 —— 原 5 道 + 新增 10 道）
    // =====================================================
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
        mirror: '你今天很在意吃完之后的身体状态——不想满嘴重油重盐，也不想吃完困得睁不开眼。干净丰富的轻简餐让你舒服又有精神。',
        hiddenTrait: '小默契：你不喜欢苦哈哈地“啃纯草”，会挑酱汁好吃、蛋白质扎实的聪明轻食。'
      },
      dishes: [
        { id: 'lb-1', shortName: '三文鱼波奇饭', name: '三文鱼牛油果波奇饭', subtitle: '厚切三文鱼丁配牛油果、毛豆海草与微酸寿司饭', prepTime: '6分钟', spice: '不辣', tags: ['清爽鲜甜', '吃完不困'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '酱汁选焙煎芝麻酱或微辣蛋黄酱都很搭。' },
        { id: 'lb-2', shortName: '牛肉帕尼尼', name: '黑椒牛肉芝士热压帕尼尼', subtitle: '面包外皮压出焦脆条纹，内夹拉丝芝士与牛肉片', prepTime: '7分钟', spice: '不辣', tags: ['热压焦脆', '芝士拉丝'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '配一杯冰美式或鲜榨橙汁干脆利落。' },
        { id: 'lb-3', shortName: '香煎鸡腿排沙拉', name: '香煎鸡腿排烤南瓜温沙拉', subtitle: '温热烤南瓜口蘑打底，配多汁去皮煎鸡腿排', prepTime: '8分钟', spice: '不辣', tags: ['温热不生冷', '高蛋白'], scenarios: ['quick-lunch', 'light-healthy', 'after-school'], pairing: '热乎烤蔬菜配嫩鸡肉，完全没有吃草感。' },
        { id: 'lb-4', shortName: '牛肉滑蛋贝果', name: '烟熏牛肉滑蛋全麦贝果', subtitle: '烘烤韧劲贝果抹黑椒奶酪，夹嫩滑炒蛋与牛肉', prepTime: '6分钟', spice: '不辣', tags: ['越嚼越香', '方便拿取'], scenarios: ['after-school', 'quick-lunch', 'light-healthy'], pairing: '对半切开包好，拿着吃很省事。' },
        { id: 'lb-5', shortName: '墨西哥鸡肉卷', name: '炙烤鸡肉牛油果卷饼', subtitle: '微焦薄饼紧裹烤鸡肉、酸爽番茄莎莎酱与玉米', prepTime: '7分钟', spice: '微辣', tags: ['酸爽开胃', '一口咬满'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '莎莎酱的番茄酸香很解腻。' },
        { id: 'lb-6', shortName: '凯撒烤鸡沙拉', name: '经典凯撒烤鸡培根沙拉碗', subtitle: '脆爽罗马生菜配嫩烤鸡胸、焦脆培根碎、温泉蛋与帕玛森芝士', prepTime: '6分钟', spice: '不辣', tags: ['咸香浓郁', '低碳高蛋白'], scenarios: ['quick-lunch', 'light-healthy', 'after-school'], pairing: '加几粒蒜香烤面包丁口感更脆。' },
        { id: 'lb-7', shortName: '金枪鱼三明治', name: '厚切金枪鱼甜玉米全麦三明治', subtitle: '烘烤松软全麦吐司厚夹金枪鱼泥、水果玉米粒、溏心蛋与生菜', prepTime: '5分钟', spice: '不辣', tags: ['清甜厚实', '极速拿走'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '配一瓶无糖乌龙茶或者拿铁刚刚好。' },
        { id: 'lb-8', shortName: '牛排能量碗', name: '炙烤嫩牛排藜麦杂粮能量碗', subtitle: '七分熟粉嫩牛排切片配三色藜麦、烤小番茄与西兰花', prepTime: '9分钟', spice: '不辣', tags: ['大口瘦牛肉', '健身最爱'], scenarios: ['quick-lunch', 'light-healthy', 'treat-yourself', 'after-school'], pairing: '选黑胡椒油醋汁清爽又提肉香。' },
        { id: 'lb-9', shortName: '越南鲜虾春卷', name: '牛油果大虾越南米纸春卷拼盘', subtitle: '透亮软韧米纸卷入整只熟大虾、牛油果、薄荷叶与细米粉', prepTime: '7分钟', spice: '微辣蘸汁', tags: ['清透低卡', '酸甜鱼露汁'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '蘸满青柠酸甜辣椒汁一口咬下去超清新。' },
        { id: 'lb-10', shortName: '酸奶莓果碗', name: '厚希腊酸奶蓝莓草莓坚果燕麦碗', subtitle: '绵密如冰淇淋的醇厚无糖希腊酸奶，铺满鲜蓝莓草莓与脆燕麦', prepTime: '4分钟', spice: '不辣', tags: ['冰凉绵密', '轻盈甜品餐'], scenarios: ['after-school', 'light-healthy', 'weekend-hangout'], pairing: '淋一点点天然蜂蜜或龙舌兰糖浆绝美。' },
        { id: 'lb-11', shortName: '照烧豆腐杂粮碗', name: '香煎照烧豆腐烤红薯紫甘蓝碗', subtitle: '外焦里嫩照烧老豆腐块配蜜烤红薯、鹰嘴豆与糙米饭', prepTime: '8分钟', spice: '不辣', tags: ['植物蛋白', '干净舒服'], scenarios: ['quick-lunch', 'light-healthy'], pairing: '烤红薯的自然甜味配咸甜豆腐很搭。' },
        { id: 'lb-12', shortName: '牛油果水波蛋吐司', name: '酸种欧包牛油果流心水波蛋吐司', subtitle: '外脆内韧酸种吐司厚铺黑椒牛油果泥，戳破流心水波蛋', prepTime: '7分钟', spice: '不辣', tags: ['Brunch人气', '流心治愈'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '撒一撮海盐黑胡椒碎与红甜椒粉颜值满分。' },
        { id: 'lb-13', shortName: '鸡丝荞麦冷面', name: '日式胡麻手撕鸡胸荞麦冷面', subtitle: '冰镇低GI荞麦面配嫩鸡丝、黄瓜丝、秋葵与海苔碎', prepTime: '6分钟', spice: '微辣可选', tags: ['低卡饱腹', '清爽滑顺'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '焙煎胡麻酱加一点青芥末拌荞麦面超绝。' },
        { id: 'lb-14', shortName: '三文鱼奶酪贝果', name: '烟熏三文鱼莳萝奶油奶酪贝果', subtitle: '咸鲜柔嫩烟熏三文鱼片配冰凉绵密柠檬莳萝奶酪与紫洋葱圈', prepTime: '5分钟', spice: '不辣', tags: ['经典纽约风', '咸香绵密'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '选原味或芝麻贝果烘热再夹冰奶酪口感最妙。' },
        { id: 'lb-15', shortName: '地中海烤鸡碗', name: '地中海香料烤鸡鹰嘴豆泥碗', subtitle: '柠檬百里香烤鸡腿肉配绵密鹰嘴豆泥、小黄瓜番茄与全麦皮塔饼', prepTime: '8分钟', spice: '不辣', tags: ['异域清爽', '绵密豆泥'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '用热皮塔饼抹一勺鹰嘴豆泥包烤鸡吃。' }
      ]
    },

    // =====================================================
    // 8. 异国风味（15 道）
    // =====================================================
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
        mirror: '你今天其实不是没胃口，只是对重复的家常味有点审美疲劳。来点异国香料或浓郁汤头，味觉一换心情也跟着新鲜起来。',
        hiddenTrait: '小默契：你很擅长在日常里给自己制造一点“十分钟假装在度假”的小确幸。'
      },
      dishes: [
        { id: 'gs-1', shortName: '越南牛肉河粉', name: '越南火车头生熟牛肉河粉', subtitle: '清甜牛骨汤现烫生牛肉片与牛丸，配青柠九层塔', prepTime: '8分钟', spice: '微辣可选', tags: ['清甜鲜汤', '青柠提鲜'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout'], pairing: '吃前挤半颗青柠汁进去，鲜味一下就活了。' },
        { id: 'gs-2', shortName: '豚骨拉面', name: '博多黑蒜油豚骨拉面', subtitle: '乳白猪骨浓汤配炙烤叉烧、木耳丝与溏心卤蛋', prepTime: '9分钟', spice: '不辣', tags: ['浓醇猪骨汤', '溏心卤蛋'], scenarios: ['after-school', 'late-night', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '面条硬度选“偏硬”挂汤口感最好。' },
        { id: 'gs-3', shortName: '泰式打抛饭', name: '泰式罗勒打抛猪肉煎蛋饭', subtitle: '九层塔辣椒大火快炒肉碎，配脆边流心煎蛋与香米', prepTime: '8分钟', spice: '中辣', tags: ['咸香微辣', '极速空盘'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '流心蛋黄戳破混进肉碎里，配杯泰式柠檬茶。' },
        { id: 'gs-4', shortName: '海南鸡饭', name: '新加坡海南鸡饭', subtitle: '滑嫩去骨白切鸡配鸡油香米饭，附姜蓉甜酱油辣椒三酱', prepTime: '6分钟', spice: '微辣可选', tags: ['鸡油香米', '皮滑肉嫩'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '深色甜酱油浇一点在鸡油饭上特别香。' },
        { id: 'gs-5', shortName: '石锅拌饭', name: '韩式肥牛石锅拌饭', subtitle: '五色蔬菜肥牛铺热石锅，拌太阳蛋与韩式甜辣酱', prepTime: '10分钟', spice: '微辣', tags: ['焦脆锅巴', '拌着解压'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '拌匀后往石锅壁压一压能贴出脆锅巴。' },
        { id: 'gs-6', shortName: '冬阴功汤面', name: '泰式冬阴功海鲜面', subtitle: '香茅柠檬叶酸辣椰奶汤底，配大虾鱿鱼圈与劲道面', prepTime: '10分钟', spice: '中辣', tags: ['酸辣椰香', '一秒开胃'], scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '没胃口时喝口酸辣冬阴功汤立刻精神。' },
        { id: 'gs-7', shortName: '鳗鱼饭', name: '日式炭烤蒲烧鳗鱼饭', subtitle: '厚切烤鳗鱼刷甜醇蒲烧汁铺满热米饭，撒海苔芝麻', prepTime: '12分钟', spice: '不辣', tags: ['软糯脂香', '犒劳首选'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '撒一点点山椒粉更显鳗鱼鲜甜。' },
        { id: 'gs-8', shortName: '番茄肉酱意面', name: '意式慢熬番茄牛肉酱直面', subtitle: '酸甜浓郁番茄牛肉碎慢熬成酱，裹满弹牙意面撒芝士粉', prepTime: '9分钟', spice: '不辣', tags: ['经典酸甜', '肉酱浓郁'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '配两片蒜香黄油法棍擦盘底肉酱超香。' },
        { id: 'gs-9', shortName: '奶油蘑菇意面', name: '黑松露培根奶油口蘑宽意面', subtitle: '奶香浓郁白酱裹满宽扁面，煎培根与口蘑香气四溢', prepTime: '10分钟', spice: '不辣', tags: ['奶香丝滑', '温柔满足'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '配一杯清爽冰红茶或柠檬气泡水解腻。' },
        { id: 'gs-10', shortName: '滑蛋猪排饭', name: '日式高汤洋葱滑蛋炸猪排饭', subtitle: '酥脆炸猪排在微甜昆布酱油高汤里裹上嫩滑半熟蛋液盖饭', prepTime: '10分钟', spice: '不辣', tags: ['日语谐音必胜', '甜咸嫩滑'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'treat-yourself'], pairing: '有考试或重要任务前吃碗“胜丼”讨个好彩头！' },
        { id: 'gs-11', shortName: '韩式炸酱面', name: '韩剧同款春酱肉丁炸酱面拼糖醋肉', subtitle: '微甜黑亮的洋葱肉丁春酱裹满劲道圆面，配酸甜脆糖醋肉', prepTime: '9分钟', spice: '不辣', tags: ['韩剧同款', '酱香微甜'], scenarios: ['after-school', 'late-night', 'weekend-hangout'], pairing: '夹两片亮黄色脆腌萝卜一口面一口脆。' },
        { id: 'gs-12', shortName: '新加坡叻沙', name: '娘惹椰浆咖喱海鲜叻沙粉', subtitle: '虾汤与浓郁椰浆交融成橙红微辣汤头，配大虾、鱼饼、豆卜与粗米粉', prepTime: '10分钟', spice: '微辣', tags: ['椰香浓郁', '南洋风情'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '吸满椰香辣汤的豆卜一口下去超惊艳。' },
        { id: 'gs-13', shortName: '咖喱乌冬面', name: '日式浓厚肥牛咖喱乌冬面', subtitle: '糯滑粗乌冬浸在浓稠温和的日式咖喱高汤里，配肥牛卷与温泉蛋', prepTime: '8分钟', spice: '不辣', tags: ['糯滑弹牙', '暖身浓汤'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'late-night'], pairing: '吃的时候小心咖喱汁溅到浅色衣服哦。' },
        { id: 'gs-14', shortName: '菠萝海鲜炒饭', name: '泰式鲜菠萝大虾腰果咖喱炒饭', subtitle: '酸甜多汁菠萝块、虾仁、肉松与脆腰果同炒，带淡淡黄咖喱香', prepTime: '10分钟', spice: '不辣', tags: ['果香酸甜', '口感丰富'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '菠萝果肉的酸甜配咸香肉松炒饭一点都不腻。' },
        { id: 'gs-15', shortName: '韩式芝士拉面', name: '韩式部队芝士午餐肉辛拉面小锅', subtitle: '滚烫辣汤泡面铺上一整片融化芝士、厚切午餐肉、小香肠与辣白菜', prepTime: '7分钟', spice: '微辣', tags: ['夜宵快乐锅', '芝士裹面'], scenarios: ['after-school', 'late-night', 'rainy-day', 'budget-smart'], pairing: '趁芝士刚化开挑起第一筷子拉面最幸福。' }
      ]
    },

    // =====================================================
    // 9. 街头小吃碗（14 道）
    // =====================================================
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
        mirror: '你今天不想一本正经地吃正餐，就想吃点接地气、香气直白的小吃——轻松自在、没有条条框框最让你放松。',
        hiddenTrait: '小默契：比起昂贵的漂亮餐厅，冒着热气的街角小摊往往更能让你一秒开心起来。'
      },
      dishes: [
        { id: 'ss-1', shortName: '麻辣烫', name: '老式黏糊麻酱麻辣烫', subtitle: '浓醇麻酱裹满牛筋面、响铃卷、午餐肉与青菜', prepTime: '9分钟', spice: '微辣', tags: ['麻酱浓香', '自由选菜'], scenarios: ['after-school', 'late-night', 'budget-smart', 'rainy-day'], pairing: '备注多麻酱、加蒜水和一点陈醋味道最正。' },
        { id: 'ss-2', shortName: '肉夹馍凉皮', name: '麻酱凉皮配腊汁肉夹馍', subtitle: '爽滑红油麻酱面筋凉皮，配刚烤酥的白吉馍卤肉', prepTime: '5分钟', spice: '微辣', tags: ['一脆一滑', '黄金搭档'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '再来一瓶冰镇橙味汽水，干湿冷热全齐。' },
        { id: 'ss-3', shortName: '烤冷面', name: '加料全家福东北烤冷面', subtitle: '酸甜微辣刷酱，卷鸡蛋、烤肠、金针菇与洋葱香菜', prepTime: '6分钟', spice: '微辣', tags: ['酸甜软韧', '解馋神器'], scenarios: ['after-school', 'late-night', 'budget-smart'], pairing: '配杯冰柠檬水边看剧边吃超惬意。' },
        { id: 'ss-4', shortName: '钵钵鸡', name: '乐山红油钵钵鸡配鸡汤饭', subtitle: '红油芝麻冷串入味，无骨鸡爪、贡菜、藕片配热汤饭', prepTime: '5分钟', spice: '中辣', tags: ['红油冷串', '越吃越香'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout'], pairing: '冷串配一碗温热的芽菜鸡汤饭刚好中和。' },
        { id: 'ss-5', shortName: '盐酥鸡卤肉面', name: '盐酥鸡甘梅地瓜配小拌面', subtitle: '九层塔现炸无骨盐酥鸡、甜糯地瓜条配小份卤肉面', prepTime: '9分钟', spice: '微辣可选', tags: ['酥脆解馋', '放学快乐餐'], scenarios: ['after-school', 'late-night', 'weekend-hangout'], pairing: '趁热先吃炸得酥脆的九层塔叶和盐酥鸡。' },
        { id: 'ss-6', shortName: '关东煮', name: '昆布高汤关东煮配烤饭团', subtitle: '清甜昆布汤煮福袋、白萝卜、魔芋丝与鱼丸', prepTime: '4分钟', spice: '不辣', tags: ['清甜热汤', '轻巧夜宵'], scenarios: ['after-school', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '吸透昆布汤的白萝卜蘸甜辣酱最好吃。' },
        { id: 'ss-7', shortName: '煎饼果子', name: '双蛋脆薄脆豪华煎饼果子', subtitle: '绿豆杂粮面皮摊进双黄鸡蛋，夹咔滋薄脆、里脊肉与甜面酱', prepTime: '5分钟', spice: '微辣可选', tags: ['咔滋薄脆', '捧着热乎'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'late-night'], pairing: '配一杯温热现磨豆浆，扎实又暖手。' },
        { id: 'ss-8', shortName: '臭豆腐糖油粑粑', name: '长沙爆汁臭豆腐配桂花糖油粑粑', subtitle: '外焦里嫩戳洞灌满蒜辣椒汁的臭豆腐，配软糯拉丝红糖粑粑', prepTime: '7分钟', spice: '中辣', tags: ['一咸一甜', '湘味街头'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '辣臭豆腐配甜糯糖油粑粑是神仙组合。' },
        { id: 'ss-9', shortName: '鸡蛋灌饼', name: '酥掉渣鸡蛋灌饼夹里脊培根', subtitle: '起酥层次分明的烙饼灌满蛋液，刷酱卷生菜、脆土豆丝与里脊', prepTime: '6分钟', spice: '微辣可选', tags: ['层层起酥', '性价比高'], scenarios: ['after-school', 'quick-lunch', 'budget-smart'], pairing: '配一袋冰牛奶或红枣豆浆超满足。' },
        { id: 'ss-10', shortName: '炒方便面烤鱿鱼', name: '夜市猛火炒方便面配铁板鱿鱼须', subtitle: '筋道泡面配火腿鸡蛋青菜大火干炒，加两串焦香孜然铁板鱿鱼', prepTime: '8分钟', spice: '微辣', tags: ['夜市烟火', '双倍碳水'], scenarios: ['after-school', 'late-night', 'budget-smart', 'weekend-hangout'], pairing: '只有小摊大铁锅才能炒出来的灵魂锅气。' },
        { id: 'ss-11', shortName: '章鱼小丸子炒面', name: '木鱼花章鱼烧配日式照烧炒面', subtitle: '外微脆内爆浆章鱼小丸子撒满跳舞木鱼花，配卷心菜五花肉炒面', prepTime: '8分钟', spice: '不辣', tags: ['甜咸酱香', '逛街最爱'], scenarios: ['after-school', 'weekend-hangout', 'late-night'], pairing: '小心章鱼烧刚出锅内馅烫嘴，吹一吹再咬。' },
        { id: 'ss-12', shortName: '豆腐果配冰浆', name: '贵阳恋爱豆腐果配黄瓜牛奶冰浆', subtitle: '烤得外皮鼓起焦韧的碱水豆腐塞满辣椒折耳根蘸水，配绵密冰浆', prepTime: '7分钟', spice: '中辣', tags: ['冰火两重天', '地道风味'], scenarios: ['after-school', 'late-night', 'weekend-hangout'], pairing: '吃不惯折耳根可以备注换成纯香葱酸萝卜蘸水。' },
        { id: 'ss-13', shortName: '炸串夹馍', name: '秘制刷酱里脊豆扣炸串夹热烧饼', subtitle: '现炸酥脆鸡柳、里脊、素鸡、平菇刷满甜辣孜然酱塞进热馍里', prepTime: '7分钟', spice: '微辣', tags: ['万物皆可夹', '放学回忆'], scenarios: ['after-school', 'late-night', 'budget-smart'], pairing: '炸豆扣和炸年糕刷甜辣酱必点！' },
        { id: 'ss-14', shortName: '糯米饭配豆浆', name: '温州肉汤脆油条碎糯米饭配咸/甜豆浆', subtitle: '粒粒分明热糯米浇满香菇肉燥汤汁，铺满复炸酥脆老油条碎', prepTime: '5分钟', spice: '不辣', tags: ['糯叽叽加脆油条', '极速满足'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'budget-smart'], pairing: '脆油条碎和软糯米饭咬在一起口感绝了。' }
      ]
    },

    // =====================================================
    // 10. 暖心粥汤（14 道 —— 原 4 道 + 新增 10 道）
    // =====================================================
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
        hiddenTrait: '小默契：懂得顺着身体感受做减法的人，恢复精气神的速度往往比谁都快。'
      },
      dishes: [
        { id: 'cs-1', shortName: '皮蛋瘦肉粥', name: '广式皮蛋瘦肉粥配油条', subtitle: '熬到开花绵滑的米粥配嫩肉丝皮蛋，附现炸油条', prepTime: '7分钟', spice: '不辣', tags: ['绵密顺滑', '落胃舒服'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '油条剪段泡进热粥里半秒，半脆半软最香。' },
        { id: 'cs-2', shortName: '海鲜砂锅粥', name: '潮汕鲜虾干贝砂锅粥', subtitle: '米粒吸满海鲜甜味，配开背鲜虾、干贝丝与冬菜', prepTime: '13分钟', spice: '不辣', tags: ['鲜甜海味', '热乎滚烫'], scenarios: ['late-night', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '一点点潮汕冬菜和芹菜粒把鲜味全提出来。' },
        { id: 'cs-3', shortName: '排骨炖汤饭', name: '茶树菇排骨炖盅配荷叶饭', subtitle: '隔水慢炖清亮排骨汤，配一笼荷叶香蒸饭', prepTime: '6分钟', spice: '不辣', tags: ['少油干净', '清甜原汤'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'after-school'], pairing: '先喝半盅热汤润润嗓子再吃饭。' },
        { id: 'cs-4', shortName: '花胶鸡汤饭', name: '金汤鸡肉脆米泡饭', subtitle: '浓醇金黄鸡高汤配嫩鸡腿肉，吃前撒一把脆米', prepTime: '9分钟', spice: '不辣', tags: ['浓醇金汤', '咔滋脆米'], scenarios: ['rainy-day', 'late-night', 'treat-yourself', 'light-healthy'], pairing: '脆米吃前再倒进去保留咔滋层次。' },
        { id: 'cs-5', shortName: '滑牛肉粥', name: '广式生滚窝蛋滑牛肉粥', subtitle: '滚烫绵白粥底现烫嫩牛肉片与生菜丝，姜丝提鲜暖胃', prepTime: '8分钟', spice: '不辣', tags: ['牛肉极嫩', '生滚鲜香'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'light-healthy'], pairing: '配一碟爽滑斋肠粉或者蒸凤爪刚刚好。' },
        { id: 'cs-6', shortName: '荔湾艇仔粥', name: '老广料足荔湾艇仔粥', subtitle: '绵滑粥底汇聚鱼片、鲜鱿、浮皮、脆油条丝与香脆花生米', prepTime: '8分钟', spice: '不辣', tags: ['一口多料', '地道粤味'], scenarios: ['after-school', 'late-night', 'rainy-day', 'budget-smart'], pairing: '撒一撮白胡椒粉和葱花越喝越鲜。' },
        { id: 'cs-7', shortName: '乌鸡山药炖汤饭', name: '铁棍山药红枣乌鸡汤配米饭', subtitle: '粉糯山药与乌鸡慢炖出清甜金汤，温和补气不油腻', prepTime: '7分钟', spice: '不辣', tags: ['温润回血', '女生友好'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'treat-yourself'], pairing: '搭配一盘白灼生菜或菜心营养满分。' },
        { id: 'cs-8', shortName: '南瓜小米粥配包子', name: '金黄熬稠南瓜小米粥配鲜肉大包', subtitle: '慢熬出米油的清甜南瓜小米粥，配两个松软爆汁鲜肉包与爽口小菜', prepTime: '5分钟', spice: '不辣', tags: ['养胃黄金档', '清甜软糯'], scenarios: ['after-school', 'late-night', 'light-healthy', 'budget-smart'], pairing: '肠胃疲惫的时候吃这组最温和舒服。' },
        { id: 'cs-9', shortName: '生滚鱼片粥', name: '顺德无刺生滚黑鱼片粥', subtitle: '现切薄透无刺鱼片在滚粥里烫熟，雪白滑嫩配姜丝葱花', prepTime: '9分钟', spice: '不辣', tags: ['鲜甜无刺', '高蛋白低脂'], scenarios: ['quick-lunch', 'late-night', 'rainy-day', 'light-healthy'], pairing: '滴两滴蒸鱼豉油更提鱼片鲜甜。' },
        { id: 'cs-10', shortName: '莲藕排骨汤饭', name: '湖北铫子粉糯莲藕煨排骨汤配饭', subtitle: '拉丝粉糯洪湖莲藕与排骨慢火煨出醇厚肉汤，鲜甜暖心', prepTime: '8分钟', spice: '不辣', tags: ['粉糯拉丝藕', '秋冬绝配'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '把粉藕夹进米饭里浇两勺排骨浓汤绝了。' },
        { id: 'cs-11', shortName: '香菇滑鸡粥', name: '砂锅冬菇嫩滑鸡肉粥', subtitle: '浓香冬菇丝与腌制入味的滑嫩鸡腿肉同煲，米香菌香交融', prepTime: '10分钟', spice: '不辣', tags: ['菌香浓郁', '软烂好消化'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'rainy-day', 'budget-smart'], pairing: '加个咸鸭蛋或者卤豆腐干配粥超下饭。' },
        { id: 'cs-12', shortName: '鲫鱼萝卜丝汤饭', name: '煎香鲫鱼奶白萝卜丝汤套餐', subtitle: '鲜鲫鱼先煎后煮熬出浓白鱼汤，清甜白萝卜丝吸满汤鲜', prepTime: '11分钟', spice: '不辣', tags: ['奶白鲜汤', '清润顺口'], scenarios: ['rainy-day', 'light-healthy', 'weekend-hangout'], pairing: '先慢悠悠喝完一碗热鱼汤，通体舒畅。' },
        { id: 'cs-13', shortName: '绿豆沙配蒸饺', name: '陈皮百合绿豆沙配水晶虾饺/蒸饺', subtitle: '绵密起沙带淡淡陈皮香的清润绿豆沙，配一笼热乎蒸饺', prepTime: '6分钟', spice: '不辣', tags: ['清润降燥', '闷热救星'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'budget-smart'], pairing: '燥热或上火没胃口时吃这套最降火舒服。' },
        { id: 'cs-14', shortName: '罗宋汤配烤吐司', name: '海派浓醇红烩牛肉罗宋汤配蒜香面包/米饭', subtitle: '牛肉粒、土豆、卷心菜与番茄慢炖出酸甜奶香浓汤', prepTime: '8分钟', spice: '不辣', tags: ['酸甜浓汤', '蘸面包/泡饭皆宜'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout'], pairing: '用酥脆蒜香法棍蘸满浓稠罗宋汤吃太香了。' }
      ]
    },

    // =====================================================
    // 11. 火锅局（14 道）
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
        mirror: '几个人凑在一起最怕等菜冷场。热锅咕嘟一开，各自调碗满意的蘸料，边涮边聊气氛自然就热络起来了。',
        hiddenTrait: '饭桌默契：愿意把大家口味都照顾周全的人，永远是聚会里最受欢迎的主心骨。'
      },
      dishes: [
        { id: 'hp-1', shortName: '番茄鸳鸯火锅', name: '牛油红汤拼番茄鸳鸯火锅', subtitle: '一边麻辣过瘾一边浓汤酸甜，毛肚肥牛虾滑全安排', prepTime: '10分钟', spice: '辣度自由', tags: ['众口皆宜', '聚餐首选'], scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '开涮前先盛一碗番茄汤加牛肉粒和芹菜粒喝。' },
        { id: 'hp-2', shortName: '潮汕牛肉火锅', name: '潮汕鲜切黄牛肉火锅', subtitle: '清汤锅底涮现切吊龙、匙柄与五花趾，配沙茶酱', prepTime: '8分钟', spice: '不辣', tags: ['鲜嫩肉香', '清爽不腻'], scenarios: ['after-school', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '沙茶酱加炸蒜酥和芹菜末是最地道蘸法。' },
        { id: 'hp-3', shortName: '椰子鸡火锅', name: '海南椰子水文昌鸡火锅', subtitle: '现砍青椰水煮脆嫩鸡肉，配沙姜青柠小金桔酱油', prepTime: '10分钟', spice: '微辣蘸水', tags: ['汤甜肉嫩', '身上不留味'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '鸡肉熟了先每人盛一碗清甜椰子鸡汤。' },
        { id: 'hp-4', shortName: '贵州酸汤火锅', name: '贵州红酸汤肥牛鱼火锅', subtitle: '自然发酵红酸汤煮嫩鱼片与肥牛，滴木姜子油提香', prepTime: '12分钟', spice: '中辣', tags: ['酸辣开胃', '木姜子清香'], scenarios: ['rainy-day', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '蘸水里加点脆哨和腐乳更香。' },
        { id: 'hp-5', shortName: '铜锅涮肉', name: '老北京炭火铜锅涮羊肉', subtitle: '清汤铜锅涮手切鲜羊肉，蘸浓醇二八麻酱配烧饼', prepTime: '8分钟', spice: '不辣', tags: ['麻酱醇厚', '配芝麻烧饼'], scenarios: ['rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '配两颗脆甜糖蒜和刚烤热的麻酱烧饼绝配。' },
        { id: 'hp-6', shortName: '寿喜烧', name: '日式和牛寿喜烧', subtitle: '黄油煎香大片肥牛加甜醇寿喜汁慢煮，蘸生食蛋液', prepTime: '10分钟', spice: '不辣', tags: ['甜咸奶香', '嫩滑入味'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself'], pairing: '滚烫牛肉裹一圈顺滑蛋液入口最嫩。' },
        { id: 'hp-7', shortName: '云南菌菇火锅', name: '云南鲜野生菌土鸡汤火锅', subtitle: '牛肝菌、竹荪、姬松茸与走地鸡慢熬金黄鲜汤，鲜掉眉毛', prepTime: '12分钟', spice: '不辣', tags: ['极致菌鲜', '暖身滋补'], scenarios: ['rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '煮够时间先每人连喝两碗鲜菌鸡汤再下菜。' },
        { id: 'hp-8', shortName: '冬阴功海鲜火锅', name: '泰式冬阴功活虾贝类海鲜火锅', subtitle: '浓郁酸辣椰香汤底涮罗氏虾、鲍鱼仔、花甲与妈妈面', prepTime: '10分钟', spice: '中辣', tags: ['酸辣海鲜', '异域氛围'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '最后放两包泰国妈妈泡面吸饱海鲜汤收尾。' },
        { id: 'hp-9', shortName: '胡椒猪肚鸡锅', name: '广式白胡椒浓汤猪肚包鸡火锅', subtitle: '现磨海南白胡椒熬出浓白奶汤，弹牙猪肚配嫩滑鸡肉', prepTime: '10分钟', spice: '微胡椒辣', tags: ['驱寒发汗', '浓白靓汤'], scenarios: ['rainy-day', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '加一份炸腐竹和山药片煮进胡椒白汤里绝美。' },
        { id: 'hp-10', shortName: '粥底火锅', name: '顺德绵滑米汤粥底海鲜牛肉火锅', subtitle: '熬化无米粒的丝滑米汤包裹白贝、鲜虾、滑牛肉，锁住极嫩口感', prepTime: '10分钟', spice: '不辣', tags: ['天然嫩肉粉', '温和养胃'], scenarios: ['late-night', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '最后往吸满海鲜肉汁的粥底里撒把青菜粒喝粥！' },
        { id: 'hp-11', shortName: '重庆九宫格火锅', name: '地道重庆醇厚牛油九宫格老火锅', subtitle: '红亮翻滚厚牛油锅底，中心格烫毛肚鹅肠，边格卤肥肠耙牛肉', prepTime: '10分钟', spice: '重辣过瘾', tags: ['酣畅淋漓', '重口味天花板'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '蒜泥香油碟加一点蚝油和醋最降温解辣。' },
        { id: 'hp-12', shortName: '花胶鸡火锅', name: '港式金汤花胶走地鸡海鲜火锅', subtitle: '浓稠胶质金黄鸡汤先喝汤吃鸡，再涮手打虾滑与雪花肥牛', prepTime: '10分钟', spice: '不辣', tags: ['胶质浓汤', '聚餐有排面'], scenarios: ['rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '金汤挂在食材表面根本不需要厚重蘸料。' },
        { id: 'hp-13', shortName: '韩式部队火锅', name: '韩式拉丝芝士年糕肥牛部队锅', subtitle: '辣白菜浓汤煮午餐肉、鱼饼、年糕、肥牛与辛拉面，铺满马苏里拉芝士', prepTime: '8分钟', spice: '微辣', tags: ['学生聚餐王', '性价比高'], scenarios: ['after-school', 'rainy-day', 'late-night', 'budget-smart'], pairing: '加一份芝士夹心年糕煮软了拉丝超快乐。' },
        { id: 'hp-14', shortName: '一人一锅小火锅', name: '旋转/吧台一人一锅自选风味火锅局', subtitle: '每人独立一口小铜锅（番茄/沙茶/麻辣/寿喜任选），干净自在不迁就', prepTime: '6分钟', spice: '各自任选', tags: ['口味零冲突', '社恐友好聚餐'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'light-healthy', 'budget-smart'], pairing: '有人不吃辣、有人无辣不欢时选它最完美。' }
      ]
    },

    // =====================================================
    // 12. 中式小馆炒菜（15 道 —— 原 5 道 + 新增 10 道）
    // =====================================================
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
        mirror: '你们想好好坐下来吃顿有烟火气的正餐。每个人都能夹到爱吃的，聊天也不用忙着顾锅。',
        hiddenTrait: '饭桌默契：点菜既照顾大伙口味又懂得荤素冷热平衡的人，生活里一定特别靠谱。'
      },
      dishes: [
        { id: 'sw-1', shortName: '家常菜馆', name: '糖醋小排 + 麻婆豆腐 + 蒜蓉时蔬', subtitle: '酸甜排骨开胃、麻辣豆腐拌饭、清爽青菜解腻', prepTime: '15分钟', spice: '微辣', tags: ['经典搭配', '不挑口味'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '人多再加一碗西红柿蛋汤就齐活了。' },
        { id: 'sw-2', shortName: '湘菜馆', name: '小炒黄牛肉 + 剁椒鱼头 + 手撕包菜', subtitle: '猛火湘菜鲜辣下饭，鱼头汤汁还能拌份清水面', prepTime: '16分钟', spice: '中辣', tags: ['锅气十足', '下饭神器'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '点一扎冰镇酸梅汤或柠檬水边吃边解辣。' },
        { id: 'sw-3', shortName: '粤菜茶餐厅', name: '烧鹅叉烧双拼 + 啫啫芥兰 + 老火汤', subtitle: '脆皮烧腊配酸梅酱，玉米排骨老火汤清甜润口', prepTime: '14分钟', spice: '不辣', tags: ['不辣鲜美', '吃完舒服'], scenarios: ['quick-lunch', 'weekend-hangout', 'treat-yourself', 'light-healthy'], pairing: '不吃辣的朋友在场时选粤菜馆最稳妥。' },
        { id: 'sw-4', shortName: '川菜馆', name: '沸腾水煮鱼 + 干煸四季豆 + 红糖糍粑', subtitle: '麻辣滑嫩鱼片配干香四季豆，外酥里糯红糖糍粑收尾', prepTime: '18分钟', spice: '中辣', tags: ['麻辣过瘾', '有辣有甜'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '一口辣鱼片再咬一口蘸满黄豆粉的红糖糍粑。' },
        { id: 'sw-5', shortName: '江浙菜', name: '外婆红烧肉 + 清炒虾仁 + 腌笃鲜', subtitle: '浓油赤酱软糯红烧肉，配清弹虾仁与鲜笋汤', prepTime: '16分钟', spice: '不辣', tags: ['微甜醇厚', '精致聚餐'], scenarios: ['weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '红烧肉里的卤蛋和百叶结拌饭绝佳。' },
        { id: 'sw-6', shortName: '东北菜馆', name: '老式锅包肉 + 地三鲜 + 酸菜白肉煲', subtitle: '咔滋酥脆酸甜锅包肉配扎实量大东北家常菜，实惠又过瘾', prepTime: '15分钟', spice: '不辣', tags: ['菜码超大', '酥脆酸甜'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart', 'rainy-day'], pairing: '东北菜盘子大，点菜数量记得比人数少一道！' },
        { id: 'sw-7', shortName: '北京烤鸭店', name: '枣木片皮脆烤鸭卷饼 + 椒盐鸭架 + 乾隆白菜', subtitle: '酥不腻烤鸭胸皮蘸白糖、荷叶饼卷鸭肉甜面酱黄瓜条', prepTime: '16分钟', spice: '不辣', tags: ['仪式感聚餐', '老少咸宜'], scenarios: ['weekend-hangout', 'treat-yourself', 'after-school'], pairing: '麻酱拌乾隆白菜爽脆微甜，跟烤鸭是绝配。' },
        { id: 'sw-8', shortName: '新疆菜馆', name: '沙湾大盘鸡拌皮带面 + 手抓羊肉饭 + 自制酸奶', subtitle: '浓稠红亮土豆炖鸡块铺在宽皮带面上，配胡萝卜甜香抓饭', prepTime: '16分钟', spice: '微辣', tags: ['碳水狂欢', '浓郁异域香'], scenarios: ['after-school', 'weekend-hangout', 'budget-smart', 'treat-yourself'], pairing: '饭后一人一碗撒蜂蜜葡萄干的厚酸奶超解腻。' },
        { id: 'sw-9', shortName: '云南Bistro', name: '铜锅油焖鸡 + 薄荷炸排骨 + 黑三剁拌饭', subtitle: '酥脆排骨配清凉炸薄荷叶，玫瑰老奶洋芋与菌菇鲜蔬清新开胃', prepTime: '15分钟', spice: '微辣', tags: ['山野清香', '氛围感小馆'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself'], pairing: '黑三剁舀一勺拌白米饭能直接吃光半碗。' },
        { id: 'sw-10', shortName: '徽菜馆', name: '徽州红烧臭鳜鱼 + 虎皮毛豆腐 + 刀板香笋煲', subtitle: '闻着微臭吃着蒜瓣肉紧实鲜香的臭鳜鱼，汤汁泡饭一绝', prepTime: '18分钟', spice: '微辣', tags: ['咸鲜入骨', '下饭硬菜'], scenarios: ['weekend-hangout', 'treat-yourself', 'rainy-day'], pairing: '用臭鳜鱼的浓稠酱汤泡一碗热米饭绝美。' },
        { id: 'sw-11', shortName: '客家菜', name: '客家煎酿豆腐煲 + 古法盐焗手撕鸡 + 猪肉汤', subtitle: '焦黄嫩豆腐镶鲜肉馅，咸香入骨盐焗鸡配清甜现煮猪杂瘦肉汤', prepTime: '14分钟', spice: '不辣', tags: ['咸香本味', '温和老实菜'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout'], pairing: '五指毛桃炖汤带着淡淡椰奶香特别好喝。' },
        { id: 'sw-12', shortName: '台州小海鲜', name: '家烧东海小黄鱼 + 沙蒜烧豆面 + 葱油蛏子', subtitle: '年糕吸满浓醇黄鱼汤，红薯豆面软滑鲜浓', prepTime: '16分钟', spice: '不辣', tags: ['极致鲜甜', '犒劳聚餐'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '家烧黄鱼里的手工水磨年糕比鱼还鲜美。' },
        { id: 'sw-13', shortName: '闽南菜馆', name: '砂锅麻油姜母鸭 + 脆嫩海蛎煎 + 闽南五香卷', subtitle: '老姜黑麻油慢煲至酥香入味的姜母鸭，配甜辣酱海蛎煎', prepTime: '15分钟', spice: '不辣', tags: ['麻油姜香', '暖身特色'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '锅底焦香软嫩的姜片拌米饭都好吃。' },
        { id: 'sw-14', shortName: '鲁菜馆子', name: '爆炒腰花/九转大肠 + 糖醋里脊 + 拔丝地瓜', subtitle: '醇厚酱香传统功夫菜，配拉丝香甜拔丝地瓜热闹收尾', prepTime: '17分钟', spice: '不辣', tags: ['火候功夫菜', '长辈朋友皆宜'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '拔丝地瓜趁热浸一下凉水外脆里糯不粘牙。' },
        { id: 'sw-15', shortName: '精致素菜馆', name: '黑松露菌菇煲 + 桂花糯米糖藕 + 松仁甜玉米', subtitle: '清爽雅致不油腻，菌蔬豆制品做出丰富多变的鲜甜层次', prepTime: '13分钟', spice: '不辣', tags: ['清净雅致', '零负担聚餐'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '吃完浑身轻盈，肠胃一点负担都没有。' }
      ]
    },

    // =====================================================
    // 13. 干锅烤鱼焖锅（14 道 —— 原 4 道 + 新增 10 道）
    // =====================================================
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
        mirror: '不想拿着厚菜单纠结半天，直接选口大锅最省心！端上来热气腾腾咕嘟冒泡，配菜吸饱汤汁比肉还香。',
        hiddenTrait: '饭桌默契：懂得化繁为简、直奔主题的人，连吃饭都能把效率和快乐双双拉满。'
      },
      dishes: [
        { id: 'dp-1', shortName: '麻辣香锅', name: '自选大盆麻辣香锅', subtitle: '藕片土豆午餐肉肥牛方便面一锅炒，干香麻辣', prepTime: '14分钟', spice: '辣度可选', tags: ['自由选菜', '干香下饭'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '每人报两样最爱吃的菜，必加方便面炒进去。' },
        { id: 'dp-2', shortName: '烤鱼', name: '炭火烤清江鱼（蒜香/青花椒）', subtitle: '焦脆鱼皮无小刺，魔芋结腐竹宽粉在鱼汤里越炖越香', prepTime: '18分钟', spice: '蒜香/微辣', tags: ['没有小刺', '配菜入味'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '蒜香味连不吃辣的朋友也能吃得很开心。' },
        { id: 'dp-3', shortName: '肉蟹煲', name: '鸡爪明虾年糕肉蟹煲', subtitle: '软烂脱骨鸡爪配大虾肉蟹，年糕土豆吸满浓稠酱汁', prepTime: '16分钟', spice: '微辣', tags: ['鸡爪脱骨', '浓酱拌饭'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'budget-smart'], pairing: '挖两勺煲里的浓酱汁浇在米饭上拌着吃。' },
        { id: 'dp-4', shortName: '紫苏牛蛙锅', name: '紫苏牛蛙平锅 / 三汁焖锅', subtitle: '外焦里嫩蛙腿肉配清香紫苏，或甜咸鸡翅虾仁焖锅', prepTime: '16分钟', spice: '微辣', tags: ['紧实嫩滑', '香气浓郁'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '吃到差不多时加点高汤下份乌冬面收尾。' },
        { id: 'dp-5', shortName: '铁锅炖排骨贴饼', name: '东北柴火铁锅炖排骨豆角贴玉米饼', subtitle: '浓香大铁锅慢炖排骨粉条土豆油豆角，锅边贴一圈金黄玉米饼子', prepTime: '18分钟', spice: '不辣', tags: ['锅边贴饼', '热乎扎实'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'budget-smart'], pairing: '玉米饼下半截浸在排骨浓汤里半脆半软绝了！' },
        { id: 'dp-6', shortName: '干锅肥肠花菜', name: '滋滋小铁锅干锅肥肠 + 干锅有机花菜', subtitle: '先卤后炸外焦里糯的干锅肥肠，配五花肉片干煸脆爽花菜', prepTime: '14分钟', spice: '中辣', tags: ['焦香下饭', '米饭克星'], scenarios: ['after-school', 'quick-lunch', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '底下酒精炉越烘越出油香，拌饭无敌。' },
        { id: 'dp-7', shortName: '铜锅油焖鸡', name: '云南大理风味铜锅土豆油焖鸡', subtitle: '软糯高山土豆与土鸡块在黄铜锅里焖出绵稠酱汁，拌饭神锅', prepTime: '16分钟', spice: '微辣', tags: ['土豆绵沙', '浓油赤酱'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '加一份炸软面筋球进去吸饱鸡汁。' },
        { id: 'dp-8', shortName: '干锅虾', name: '香脆开背干锅大虾配炸藕条年糕', subtitle: '大虾开背过油炸得连壳酥脆入味，配外脆内糯炸年糕与土豆条', prepTime: '15分钟', spice: '微辣', tags: ['酥脆连壳吃', '咸香干爽'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself', 'late-night'], pairing: '里面的炸藕条和脆年糕条抢着吃。' },
        { id: 'dp-9', shortName: '芋儿鸡', name: '川味软糯化沙红汤芋儿鸡锅', subtitle: '一抿就在嘴里化开的粉糯小芋头配脱骨鸡肉与软糯竹笋', prepTime: '16分钟', spice: '中辣', tags: ['芋头即化', '麻辣软糯'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'budget-smart'], pairing: '糯叽叽星人吃到粉糯芋儿会幸福得眯起眼。' },
        { id: 'dp-10', shortName: '酱大骨羊蝎子锅', name: '热气腾腾浓汤羊蝎子 / 酱牛脊骨啃骨锅', subtitle: '炖到酥烂脱骨的带髓脊骨肉，戴上手套大口啃肉吸骨髓再涮白菜冻豆腐', prepTime: '12分钟', spice: '微辣可选', tags: ['大口啃骨', '寒冬神器'], scenarios: ['after-school', 'rainy-day', 'late-night', 'weekend-hangout'], pairing: '最后在浓郁骨汤里扯一份手工面片收尾。' },
        { id: 'dp-11', shortName: '美蛙鱼头锅', name: '老坛酸菜/红油美蛙鱼头砂锅局', subtitle: '个大紧实的蒜瓣蛙肉配鲜嫩鱼头，酸辣或红汤滚烫过瘾', prepTime: '16分钟', spice: '中辣', tags: ['嫩滑双鲜', '酣畅聚会'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '配一碗加满酥黄豆葱花的原汤蘸碟。' },
        { id: 'dp-12', shortName: '顺德焖鹅锅', name: '广式柱侯酱香顺德碌鹅/火焰醉鹅锅', subtitle: '鹅肉紧实不柴吸满南乳柱侯陈皮浓汁，加蒜苗芹菜越焖越香', prepTime: '18分钟', spice: '不辣', tags: ['浓郁粤式酱香', '冬日进补'], scenarios: ['rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '加一份炸腐竹和生菜烫进浓鹅汁里。' },
        { id: 'dp-13', shortName: '小龙虾双拼', name: '金汤蒜蓉 + 经典十三香小龙虾双拼盆', subtitle: '虾肉Q弹饱满，蒜蓉汤汁还能拌两份清水面，聊天剥虾不玩手机', prepTime: '16分钟', spice: '微辣', tags: ['放下手机专心聊', '蒜蓉拌面神'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '蒜蓉虾盆里必加一份清水细面裹满金黄蒜汁！' },
        { id: 'dp-14', shortName: '脆皮猪蹄煲', name: '先卤后烤滋滋香辣猪蹄黄豆煲', subtitle: '软糯Q弹又带焦香皮的半切猪蹄，配软绵黄豆与青红椒同煲', prepTime: '15分钟', spice: '微辣', tags: ['满满胶原', '糯弹焦香'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '配一盘酸辣拍黄瓜清爽解腻。' }
      ]
    },

    // =====================================================
    // 14. 烧烤与烤肉（13 道 —— 原 3 道 + 新增 10 道）
    // =====================================================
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
        mirror: '你们这顿饭不光是为了填饱肚子，更是为了放松解馋。炭火烤串或烤肉自带热闹松弛的气场，最适合边烤边聊。',
        hiddenTrait: '饭桌默契：懂得用一顿滋滋冒油的烤肉及时清空烦恼的人，心理弹性都超强。'
      },
      dishes: [
        { id: 'bq-1', shortName: '韩式烤肉', name: '韩式厚切五花肉烤肉局', subtitle: '五花肉烤到两面焦黄，配烤泡菜蒜片包进脆生菜', prepTime: '8分钟', spice: '微辣', tags: ['生菜包肉', '小菜免费续'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'treat-yourself'], pairing: '生菜叶里放片肉、烤蒜和泡菜一口塞最香。' },
        { id: 'bq-2', shortName: '烧烤撸串', name: '炭火羊肉串 + 蒜蓉茄子 + 烤面包片', subtitle: '孜然现烤肉串配蒜香粉丝整茄与酥甜烤吐司', prepTime: '14分钟', spice: '微辣', tags: ['夜宵灵魂', '丰俭由人'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '烤年糕和五花肉卷金针菇也是必点项。' },
        { id: 'bq-3', shortName: '日式烧肉', name: '日式炭火牛舌与和牛烧肉', subtitle: '厚切牛舌配鲜柠檬汁，雪花牛小排配葱盐温泉蛋饭', prepTime: '8分钟', spice: '不辣', tags: ['肉质细腻', '精致犒劳'], scenarios: ['weekend-hangout', 'treat-yourself', 'late-night'], pairing: '烤好的牛舌挤一点柠檬汁清爽弹牙。' },
        { id: 'bq-4', shortName: '淄博烧烤小饼', name: '淄博小炉复热烤串卷小饼香葱局', subtitle: '半熟肉串上桌小炭炉热乎烘着，小饼一折撸下肉串抹蒜蓉酱夹小葱', prepTime: '10分钟', spice: '微辣', tags: ['灵魂三件套', '参与感拉满'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '带皮五花肉和蒜瓣肉卷小饼最香！' },
        { id: 'bq-5', shortName: '西昌火盆烧烤', name: '西昌炭火大竹签烤五花小猪肉配包浆豆腐', subtitle: '大片腌制猪肉串在火盆边烤得滋滋响，裹满黄豆粉干辣椒面生菜包吃', prepTime: '10分钟', spice: '中辣', tags: ['大块过瘾', '黄豆粉奇香'], scenarios: ['late-night', 'weekend-hangout', 'treat-yourself'], pairing: '锡纸烤脑花和包浆豆腐放网边慢烘超绝。' },
        { id: 'bq-6', shortName: '炭烤生蚝海鲜局', name: '湛江蒜蓉炭烤生蚝扇贝配海鲜砂锅粥', subtitle: '肥美多汁现开生蚝铺满金银蒜蓉烤到咕嘟冒泡，配热粥暖胃', prepTime: '12分钟', spice: '微辣可选', tags: ['鲜甜爆汁', '夜宵顶配'], scenarios: ['late-night', 'weekend-hangout', 'treat-yourself'], pairing: '生蚝壳里的蒜蓉海鲜原汁一定要小心喝掉。' },
        { id: 'bq-7', shortName: '齐齐哈尔烤肉', name: '东北齐齐哈尔洋葱香菜现拌鲜牛肉烤盘', subtitle: '大片鲜牛肉现切现拌洋葱碎香菜籽油，铺上铁盘滋啦一煎满屋飘香', prepTime: '8分钟', spice: '微辣', tags: ['肉香纯粹', '性价比吃肉'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '蘸东北干料（芝麻花生碎孜然面）香迷糊了。' },
        { id: 'bq-8', shortName: '延边烤串配冷面', name: '延边自动旋转烤肉串配冰碴大冷面', subtitle: '桌前齿轮自动转着烤肥瘦肉串牛板筋，配酸甜冰爽荞麦大冷面与锅包肉', prepTime: '10分钟', spice: '微辣', tags: ['解放双手', '冰火绝配'], scenarios: ['after-school', 'late-night', 'weekend-hangout'], pairing: '热辣烤串配一口带冰碴的酸甜冷面汤太爽了。' },
        { id: 'bq-9', shortName: '宜宾把把烧', name: '川南猛火宜宾把把烧（烤鼻筋/牛肉/小苕皮）', subtitle: '大把小签猛火快烤锁汁，软糯苕皮夹酸萝卜葱花一口一串停不下', prepTime: '13分钟', spice: '中辣', tags: ['一口一签', '椒麻脆嫩'], scenarios: ['after-school', 'late-night', 'weekend-hangout'], pairing: '配一碗冰镇手搓冰粉或凉糕解辣。' },
        { id: 'bq-10', shortName: '韩式芝士排骨', name: '韩式热熔马苏里拉芝士缠甜辣排骨锅', subtitle: '外圈甜辣入味肋排，内圈融化成河的拉丝芝士配玉米鸡蛋羹与金枪鱼饭团', prepTime: '12分钟', spice: '微辣', tags: ['芝士瀑布拉丝', '聚会拍照王'], scenarios: ['after-school', 'weekend-hangout', 'treat-yourself'], pairing: '趁芝士热乎在排骨上绕三圈立刻开吃！' },
        { id: 'bq-11', shortName: '日式烧鸟居酒屋', name: '炭火京葱鸡腿肉烧鸟拼盘配明太子西葫芦', subtitle: '备长炭现烤焦香多汁鸡腿串、鸡皮、鸡肉丸蘸蛋黄，聊天小酌氛围好', prepTime: '14分钟', spice: '不辣', tags: ['焦香多汁', '轻松深聊局'], scenarios: ['late-night', 'weekend-hangout', 'treat-yourself'], pairing: '再来一碗热乎茶泡饭或烤饭团垫肚子。' },
        { id: 'bq-12', shortName: '美式烟熏烤肉', name: '德州果木慢熏牛胸肉猪肋排大拼盘', subtitle: '低温慢熏十小时一撕即烂的多汁牛胸肉与甜香肋排，配酸黄瓜玉米面包', prepTime: '12分钟', spice: '不辣', tags: ['肉食狂欢', '果木熏香'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '把烟熏手撕猪肉夹进小餐包加酸黄瓜吃。' },
        { id: 'bq-13', shortName: '傣味香茅烤鱼烧烤', name: '西双版纳香茅草烤罗非鱼配烤五花菌菇局', subtitle: '鱼肚塞满香茅芫荽炭烤出清新奇香，配傣味青柠小米辣蘸水', prepTime: '16分钟', spice: '中辣', tags: ['清香酸辣', '特色烧烤'], scenarios: ['late-night', 'weekend-hangout', 'treat-yourself'], pairing: '点一扎冰镇泡鲁达（椰奶面包干）绝配！' }
      ]
    },

    // =====================================================
    // 15. 广式点心与小吃茶局（12 道 —— 原 2 道 + 新增 10 道）
    // =====================================================
    {
      id: 'dim-sum-social',
      name: '点心小吃茶局',
      shortName: '点心早茶',
      art: 'assets/art-feast.jpg',
      vibeTags: ['feast', 'soft', 'light', 'savory'],
      minDiners: 2,
      maxDiners: 10,
      scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself', 'light-healthy', 'budget-smart'],
      archetype: {
        code: '茶点组',
        title: '每样都想尝两口的精致派',
        tribeShare: '5.5%',
        tagline: '一笼三四件，摆满一桌小笼碟子，咸的甜的脆的糯的一次全吃到。',
        mirror: '不想吃满桌大油大辣，点心小吃局最从容惬意。每样分着吃一两颗，花样繁多又不撑肚。',
        hiddenTrait: '饭桌默契：喜欢丰富小份点心的人，往往对生活有着细腻可爱的好奇心。'
      },
      dishes: [
        { id: 'ds-1', shortName: '广式早茶点心', name: '虾饺 + 金沙红米肠 + 豉汁凤爪 + 流沙包', subtitle: '外软内脆鲜虾红米肠、软糯凤爪与咸甜爆浆流沙包', prepTime: '12分钟', spice: '不辣', tags: ['花样丰富', '聊天好局'], scenarios: ['quick-lunch', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '红米肠蘸花生酱和酱油两种蘸料都试试。' },
        { id: 'ds-2', shortName: '小笼包鸭血粉丝', name: '小笼生煎 + 鸭血粉丝汤 + 酒酿圆子', subtitle: '江南包点配热乎鸭血粉丝汤，小甜汤清爽收尾', prepTime: '10分钟', spice: '不辣', tags: ['清爽实惠', '出餐很快'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'rainy-day', 'budget-smart'], pairing: '有汤有包有甜品，人均不高还吃得很精致。' },
        { id: 'ds-3', shortName: '顺德桑拿鸡蒸锅', name: '顺德虫草花桑拿无骨鸡 + 桑拿鱼片 + 锅底南瓜粥', subtitle: '荷叶铺底蒸汽4分钟锁住鸡肉极致脆嫩，滴落精华汇入底层热粥', prepTime: '10分钟', spice: '不辣', tags: ['原汁原味', '鲜嫩天花板'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '蒸完肉揭开隔层喝底下那锅鲜粥太绝了。' },
        { id: 'ds-4', shortName: '潮汕卤鹅夜茶', name: '潮汕澄海狮头鹅拼盘 + 炸粿肉 + 蚝烙 + 白糜', subtitle: '醇香卤鹅肉鹅翅配金黄酥脆腐皮粿肉，一碗热白粥搭百碟杂咸小菜', prepTime: '10分钟', spice: '不辣', tags: ['地道夜茶', '丰盛清爽'], scenarios: ['late-night', 'weekend-hangout', 'treat-yourself', 'after-school'], pairing: '卤鹅一定要蘸蒜泥白醋汁提鲜解腻。' },
        { id: 'ds-5', shortName: '扬州早茶局', name: '扬州三丁包 + 翡翠烧卖 + 大煮干丝 + 蟹黄汤包', subtitle: '吸管吸汤蟹黄包、清鲜入味鸡汁煮干丝，雅致舒缓的淮扬茶点桌', prepTime: '12分钟', spice: '不辣', tags: ['江南雅韵', '清鲜慢享'], scenarios: ['quick-lunch', 'rainy-day', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '配一杯绿杨春清茶慢慢聊一整个下午。' },
        { id: 'ds-6', shortName: '港式冰室拼桌', name: '漏奶华/西多士 + 冰火菠萝油 + 生炸大鸡腿 + 冻柠茶', subtitle: '花生酱黄油爆浆西多士配刚出炉酥皮菠萝油与脆皮爆汁鸡髀', prepTime: '9分钟', spice: '不辣', tags: ['快乐热量局', '放学下午茶'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '甜点炸物大家切开分着吃，过瘾又不腻。' },
        { id: 'ds-7', shortName: '武汉小吃拼桌', name: '老通城风味三鲜豆皮 + 重油烧麦 + 酥脆面窝 + 桂花糊米酒', subtitle: '外皮金黄焦脆内裹糯米肉丁笋丁的三鲜豆皮，配胡椒浓香软糯烧麦', prepTime: '9分钟', spice: '微胡椒', tags: ['碳水博物馆', '平价扎实'], scenarios: ['after-school', 'quick-lunch', 'budget-smart', 'weekend-hangout'], pairing: '一碗温润微甜的桂花糊米酒把咸香托得刚刚好。' },
        { id: 'ds-8', shortName: '成都名小吃桌', name: '钟水饺 + 甜水面 + 红糖三大炮 + 现烤蛋烘糕', subtitle: '甜辣红油水饺、筷子粗筋道甜水面配奶油肉松/麻辣牛肉蛋烘糕', prepTime: '9分钟', spice: '微辣甜香', tags: ['每碗小份尝遍', '甜辣快乐'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'budget-smart'], pairing: '每样点小份大家分着尝，一次打卡七八样！' },
        { id: 'ds-9', shortName: '老北京门钉肉饼局', name: '爆汁牛肉门钉肉饼 + 驴打滚 + 豌豆黄 + 酸辣肚丝汤', subtitle: '两面金黄一咬满口浓汤的厚实牛肉饼，配细腻冰凉豌豆黄与软糯驴打滚', prepTime: '11分钟', spice: '不辣', tags: ['一口爆肉汤', '有荤有甜点'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'budget-smart'], pairing: '门钉肉饼刚上桌千万别猛咬，小心汤汁滋出来！' },
        { id: 'ds-10', shortName: '闽南小吃分享桌', name: '泉州炸醋肉 + 肉燕扁食汤 + 烧肉粽 + 绵密花生汤', subtitle: '酸香微酥现炸醋肉、皮脆如纸肉燕清汤与香甜软烂热花生汤', prepTime: '10分钟', spice: '不辣', tags: ['温润闽味', '咸甜皆宜'], scenarios: ['after-school', 'quick-lunch', 'rainy-day', 'weekend-hangout', 'budget-smart'], pairing: '烧肉粽淋一点花生酱和甜辣酱超地道。' },
        { id: 'ds-11', shortName: '广式糖水小吃铺', name: '咖喱鱼蛋萝卜牛杂 + 混酱猪肠粉 + 杨枝甘露 / 双皮奶', subtitle: '先吃浓香惹味的咖喱鱼蛋牛杂和麻酱甜酱肠粉，再用冰爽糖水收尾', prepTime: '7分钟', spice: '微辣可选', tags: ['先咸后甜', '轻松夜宵小聚'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '红豆双皮奶选冷热都巨治愈。' },
        { id: 'ds-12', shortName: '新中式茶点雅集', name: '松茸素蒸饺 + 黑金核桃包 + 桂花拉糕 + 围炉冷泡茶', subtitle: '低糖少油的精致手工蒸点与软糯糕点，环境安静适合慢慢聊天', prepTime: '10分钟', spice: '不辣', tags: ['安静聊天局', '轻盈高颜值'], scenarios: ['light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '配一壶白桃乌龙或者陈皮白茶清香解腻。' }
      ]
    },

    // =====================================================
    // 16. 披萨西餐与异国聚餐（13 道 —— 原 3 道 + 新增 10 道）
    // =====================================================
    {
      id: 'western-global-share',
      name: '披萨西餐与异国桌',
      shortName: '披萨泰餐西餐',
      art: 'assets/art-fresh.jpg',
      vibeTags: ['feast', 'fresh', 'crispy', 'zesty'],
      minDiners: 2,
      maxDiners: 10,
      scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'treat-yourself', 'late-night'],
      archetype: {
        code: '分享组',
        title: '轻松分食的周末松弛派',
        tribeShare: '5.9%',
        tagline: '一人拿一角热乎拉丝披萨，或者来桌酸甜椰香的泰菜，自带放假感。',
        mirror: '想换换日常中餐以外的聚会口味。色彩明快、分食方便的异国分享桌，一坐下来就有种轻松放假的好心情。',
        hiddenTrait: '饭桌默契：懂得给普通聚餐加一点度假仪式感的人，总能把平淡日子过得闪闪发光。'
      },
      dishes: [
        { id: 'wg-1', shortName: '双拼披萨烤翅', name: '手工薄底双拼披萨 + 烤鸡翅 + 肉酱意面', subtitle: '现烤拉丝双拼披萨配蜂蜜芥末烤翅与沙拉', prepTime: '15分钟', spice: '不辣', tags: ['芝士拉丝', '分食方便'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '点双拼披萨一次能吃到两种口味最划算。' },
        { id: 'wg-2', shortName: '泰式料理', name: '泰式黄咖喱虾/蟹 + 冬阴功汤 + 炭烤猪颈肉', subtitle: '椰香黄咖喱拌泰国香米饭，配芒果糯米饭收尾', prepTime: '16分钟', spice: '微辣', tags: ['酸辣椰香', '超开胃'], scenarios: ['weekend-hangout', 'treat-yourself', 'after-school'], pairing: '浓郁黄咖喱汁直接浇在香米饭上拌着吃。' },
        { id: 'wg-3', shortName: '手作汉堡薯条', name: '厚切和牛汉堡 + 松露粗薯条分享局', subtitle: '多汁厚肉饼汉堡配现炸粗薯条、炸鸡块与奶昔', prepTime: '11分钟', spice: '不辣', tags: ['扎实肉饼', '放学解压'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '刚炸出来的粗薯条蘸松露酱或奶昔都好吃。' },
        { id: 'wg-4', shortName: '西班牙海鲜饭', name: '铁盘藏红花西班牙海鲜饭 + 橄榄油蒜香虾 Tapas', subtitle: '焦香微韧锅底米粒吸饱大虾青口鱿鱼海鲜汤，配法棍蘸蒜香虾油', prepTime: '18分钟', spice: '不辣', tags: ['柠檬海鲜香', '约会小聚高分'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '吃前把新鲜柠檬汁均匀挤在整盘海鲜饭上。' },
        { id: 'wg-5', shortName: '墨西哥Taco拼盘', name: '墨西哥手撕牛肉/烤鸡塔可 Taco 拼盘 + 脆玉米片牛油果酱', subtitle: '软脆玉米饼夹满多汁烤肉、酸奶油与莎莎酱，手拿着吃轻松又热闹', prepTime: '12分钟', spice: '微辣', tags: ['清爽酸辣', '轻松派对感'], scenarios: ['after-school', 'quick-lunch', 'weekend-hangout', 'late-night'], pairing: '脆玉米片挖一大勺现捣牛油果酱超上头。' },
        { id: 'wg-6', shortName: '意式Bistro牛排桌', name: '炭烤谷饲眼肉牛排拼盘 + 布拉塔奶酪番茄沙拉 + 提拉米苏', subtitle: '切块分享的粉嫩多汁牛排配爆浆奶酪小番茄与手工意面', prepTime: '16分钟', spice: '不辣', tags: ['仪式感犒劳', '氛围感满分'], scenarios: ['weekend-hangout', 'treat-yourself'], pairing: '切开布拉塔奶酪流心配油醋小番茄清新解腻。' },
        { id: 'wg-7', shortName: '印度黄油鸡配烤馕', name: '浓郁番茄奶油黄油鸡咖喱 + 现烤蒜香芝士馕 Naan', subtitle: '温柔浓郁完全不呛辣的黄油鸡肉咖喱，撕下热乎韧劲烤馕蘸满浓酱', prepTime: '14分钟', spice: '微香料不辣', tags: ['烤馕蘸浓酱', '异域惊喜'], scenarios: ['after-school', 'rainy-day', 'weekend-hangout', 'treat-yourself'], pairing: '芝士蒜香烤馕趁热撕开拉丝蘸咖喱绝了！' },
        { id: 'wg-8', shortName: '越南菜分享桌', name: '甘蔗虾 + 酥脆炸春卷 + 炭烤猪排檬粉 + 越南滴漏炼乳冰咖啡', subtitle: '外酥里嫩甘蔗虾裹生菜薄荷叶蘸鱼露，清爽酸甜不油腻', prepTime: '13分钟', spice: '微辣蘸汁', tags: ['草本清爽', '夏日/轻聚会首选'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout'], pairing: '把炸春卷用生菜叶包着薄荷九层塔蘸汁吃最地道。' },
        { id: 'wg-9', shortName: '韩式炸鸡双拼', name: '韩式琥珀甜辣拼雪花芝士无骨炸鸡 + 爆浆芝士球', subtitle: '外壳咔滋薄脆不回软的双味炸鸡，配酸甜白萝卜丁解腻', prepTime: '14分钟', spice: '甜辣/不辣', tags: ['追剧聊天王', '咔滋酥脆'], scenarios: ['after-school', 'late-night', 'weekend-hangout', 'budget-smart'], pairing: '酸甜脆白萝卜丁是灵魂续航器，能多吃好几块。' },
        { id: 'wg-10', shortName: '寿司天妇罗拼盘', name: '火炙三文鱼鳗鱼创意卷寿司船 + 现炸大虾蔬菜天妇罗', subtitle: '焦香微融蛋黄酱火炙寿司卷配轻薄酥脆天妇罗与热味增汤', prepTime: '13分钟', spice: '不辣', tags: ['干净精致', '不油烟聚餐'], scenarios: ['after-school', 'quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '天妇罗趁热蘸萝卜泥天妇罗汁清爽酥脆。' },
        { id: 'wg-11', shortName: '德式脆皮猪肘香肠', name: '德式咔滋脆皮烤猪肘 + 爆汁风味烤肠拼盘 + 酸菜土豆泥', subtitle: '表皮烤到酥脆作响、内里软嫩的猪肘配德式酸菜解腻，大口吃肉超爽', prepTime: '16分钟', spice: '不辣', tags: ['大口肉食局', '脆皮爆汁'], scenarios: ['weekend-hangout', 'treat-yourself', 'late-night'], pairing: '每一口脆皮肘子配一叉子微酸脆爽的酸菜与黄芥末。' },
        { id: 'wg-12', shortName: '中东烤肉口袋饼', name: '炭烤香料牛羊鸡肉串拼盘 + 丝滑鹰嘴豆泥热口袋饼', subtitle: '焦香多汁大串烤肉配柠檬橄榄油沙拉、酸奶黄瓜酱与空心麦香饼', prepTime: '14分钟', spice: '不辣', tags: ['高蛋白吃肉', '异域新奇'], scenarios: ['quick-lunch', 'light-healthy', 'weekend-hangout', 'treat-yourself'], pairing: '把烤肉蔬菜和酸奶酱全塞进口袋饼里大口咬。' },
        { id: 'wg-13', shortName: '全天候Brunch拼盘', name: '流心班尼迪克蛋 + 舒芙蕾莓果松饼 + 德式煎肠培根大满贯', subtitle: '切开流心的荷兰酱水波蛋配空气感云朵松饼，咸甜颜值双在线', prepTime: '14分钟', spice: '不辣', tags: ['周末松弛感', '咸甜都有'], scenarios: ['quick-lunch', 'weekend-hangout', 'treat-yourself'], pairing: '配冰拿铁或者鲜榨果蔬汁，慢悠悠聊半天。' }
      ]
    }
  ]
};
