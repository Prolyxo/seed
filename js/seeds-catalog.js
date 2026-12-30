/**
 * Lazy-loaded multilingual seed catalog (62 common vegetables, herbs, fruits, and flowers).
 * Aliases cover EN, FR, ES, ZH, HI, AR, PT, RU, DE, JA, IT, ID, and Latin botanical names.
 */

export const SEEDS_CATALOG = Object.freeze([
  // === VEGETABLES (24) ===
  {
    id: 'tomato',
    latin: 'Solanum lycopersicum',
    category: 'vegetable',
    art: 'tomato',
    indoor: [2, 4],
    outdoor: [5, 5],
    harvest: [7, 10],
    temp: '20–25 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'tender',
    aliases: ['tomato', 'tomatoes', 'tomate', 'tomates', '番茄', '西红柿', 'टमाटर', 'طماطم', 'بندورة', 'помидор', 'томат', 'томаты', 'トマト', 'pomodoro', 'pomodori', 'tomat'],
  },
  {
    id: 'carrot',
    latin: 'Daucus carota',
    category: 'vegetable',
    art: 'carrot',
    indoor: null,
    outdoor: [3, 7],
    harvest: [6, 11],
    temp: null,
    sun: 'full',
    water: 'moderate',
    hardiness: 'half_hardy',
    aliases: ['carrot', 'carrots', 'carotte', 'carottes', 'zanahoria', 'zanahorias', '胡萝卜', 'गाजर', 'جزر', 'cenoura', 'морковь', 'морковка', 'möhre', 'karotte', '人参', 'ニンジン', 'carota', 'carote', 'wortel'],
  },
  {
    id: 'radish',
    latin: 'Raphanus sativus',
    category: 'vegetable',
    art: 'radish',
    indoor: null,
    outdoor: [3, 9],
    harvest: [4, 10],
    temp: null,
    sun: 'part_shade',
    water: 'high',
    hardiness: 'half_hardy',
    aliases: ['radish', 'radishes', 'radis', 'rábano', 'rábanos', 'rabanito', '萝卜', '樱桃萝卜', 'मूली', 'فجل', 'rabanete', 'редис', 'редиска', 'radieschen', 'ラディッシュ', '二十日大根', 'ravanello', 'ravanelli', 'lobak'],
  },
  {
    id: 'lettuce',
    latin: 'Lactuca sativa',
    category: 'vegetable',
    art: 'lettuce',
    indoor: [2, 3],
    outdoor: [3, 9],
    harvest: [5, 11],
    temp: '15–20 °C',
    sun: 'part_shade',
    water: 'high',
    hardiness: 'half_hardy',
    aliases: ['lettuce', 'laitue', 'salade', 'lechuga', '生菜', '莴苣', 'सलाद पत्ता', 'लेट्यूस', 'خس', 'alface', 'салат', 'латук', 'salat', 'kopfsalat', 'レタス', 'lattuga', 'selada'],
  },
  {
    id: 'zucchini',
    latin: 'Cucurbita pepo',
    category: 'vegetable',
    art: 'zucchini',
    indoor: [4, 4],
    outdoor: [5, 6],
    harvest: [7, 10],
    temp: '20–24 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'tender',
    aliases: ['zucchini', 'courgette', 'courgettes', 'calabacín', 'calabacin', '西葫芦', 'तोरई', 'ज़ुकीनी', 'كوسة', 'كوسا', 'abobrinha', 'кабачок', 'цукини', 'ズッキーニ', 'zucchina', 'zucchine', 'zukini'],
  },
  {
    id: 'pumpkin',
    latin: 'Cucurbita maxima',
    category: 'vegetable',
    art: 'pumpkin',
    indoor: [4, 4],
    outdoor: [5, 6],
    harvest: [9, 11],
    temp: '20–25 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'tender',
    aliases: ['pumpkin', 'squash', 'potiron', 'citrouille', 'courge', 'calabaza', '南瓜', 'कद्दू', 'يقطين', 'قرع', 'abóbora', 'abobora', 'тыква', 'kürbis', 'kurbis', 'かぼちゃ', 'カボチャ', 'zucca', 'labu'],
  },
  {
    id: 'cucumber',
    latin: 'Cucumis sativus',
    category: 'vegetable',
    art: 'cucumber',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [7, 9],
    temp: '22–26 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'tender',
    aliases: ['cucumber', 'cucumbers', 'concombre', 'concombres', 'pepino', '黄瓜', 'खीरा', 'خيار', 'огурец', 'огурцы', 'gurke', 'きゅうり', 'キュウリ', 'cetriolo', 'timun', 'mentimun'],
  },
  {
    id: 'bell_pepper',
    latin: 'Capsicum annuum',
    category: 'vegetable',
    art: 'bell_pepper',
    indoor: [2, 3],
    outdoor: [5, 6],
    harvest: [7, 10],
    temp: '24–28 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'tender',
    aliases: ['bell pepper', 'sweet pepper', 'pepper', 'poivron', 'poivrons', 'pimiento', '甜椒', '青椒', '彩椒', 'शिमला मिर्च', 'فلفل حلو', 'فلفل رومي', 'pimentão', 'pimentao', 'перец', 'болгарский перец', 'paprika', 'ピーマン', 'パプリカ', 'peperone', 'paprika manis'],
  },
  {
    id: 'chili_pepper',
    latin: 'Capsicum frutescens',
    category: 'vegetable',
    art: 'chili_pepper',
    indoor: [2, 3],
    outdoor: [5, 6],
    harvest: [7, 11],
    temp: '24–28 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'frost_free',
    aliases: ['chili', 'chilli', 'chili pepper', 'hot pepper', 'piment', 'piments', 'chile', 'guindilla', '辣椒', '朝天椒', 'मिर्च', 'हरी मिर्च', 'فلفل حار', 'pimenta', 'острый перец', 'чили', 'chilischote', '唐辛子', 'トウガラシ', 'peperoncino', 'cabai', 'cabe'],
  },
  {
    id: 'eggplant',
    latin: 'Solanum melongena',
    category: 'vegetable',
    art: 'eggplant',
    indoor: [2, 3],
    outdoor: [5, 6],
    harvest: [7, 10],
    temp: '24–28 °C',
    sun: 'full_sheltered',
    water: 'high',
    hardiness: 'tender',
    aliases: ['eggplant', 'aubergine', 'aubergines', 'berenjena', '茄子', 'बैंगन', 'باذنجان', 'berinjela', 'баклажан', 'ナス', 'なす', 'melanzana', 'terong', 'terung'],
  },
  {
    id: 'green_bean',
    latin: 'Phaseolus vulgaris',
    category: 'vegetable',
    art: 'green_bean',
    indoor: null,
    outdoor: [5, 7],
    harvest: [7, 10],
    temp: null,
    sun: 'full',
    water: 'moderate',
    hardiness: 'tender',
    aliases: ['bean', 'beans', 'green bean', 'haricot', 'haricots', 'haricot vert', 'judía', 'judia', 'alubia', '四季豆', '菜豆', '豆角', 'बीन्स', 'सेम', 'فاصوليا', 'feijão', 'feijao', 'фасоль', 'bohne', 'bohnen', 'いんげん', 'fagiolo', 'fagiolino', 'buncis'],
  },
  {
    id: 'pea',
    latin: 'Pisum sativum',
    category: 'vegetable',
    art: 'pea',
    indoor: null,
    outdoor: [2, 5],
    harvest: [5, 7],
    temp: null,
    sun: 'part_shade',
    water: 'moderate',
    hardiness: 'half_hardy',
    aliases: ['pea', 'peas', 'garden pea', 'pois', 'petit pois', 'guisante', 'guisantes', '豌豆', 'मटर', 'بازلاء', 'ervilha', 'горох', 'горошек', 'erbse', 'erbsen', 'エンドウ', 'えんどう', 'pisello', 'piselli', 'kacang polong'],
  },
  {
    id: 'spinach',
    latin: 'Spinacia oleracea',
    category: 'vegetable',
    art: 'spinach',
    indoor: null,
    outdoor: [3, 4],
    harvest: [5, 11],
    temp: null,
    sun: 'part_shade',
    water: 'high',
    hardiness: 'hardy',
    aliases: ['spinach', 'épinard', 'epinard', 'épinards', 'espinaca', 'espinacas', '菠菜', 'पालक', 'سبانخ', 'espinafre', 'шпинат', 'spinat', 'ほうれん草', 'ホウレンソウ', 'spinaci', 'bayam'],
  },
  {
    id: 'beetroot',
    latin: 'Beta vulgaris',
    category: 'vegetable',
    art: 'beetroot',
    indoor: [3, 4],
    outdoor: [4, 7],
    harvest: [7, 11],
    temp: '15–20 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'half_hardy',
    aliases: ['beet', 'beetroot', 'betterave', 'betteraves', 'remolacha', '甜菜根', '红菜头', 'चुकंदर', 'شمندر', 'بنجر', 'beterraba', 'свекла', 'свёкла', 'rote bete', 'ビーツ', 'barbabietola', 'bit'],
  },
  {
    id: 'onion',
    latin: 'Allium cepa',
    category: 'vegetable',
    art: 'onion',
    indoor: [2, 3],
    outdoor: [3, 5],
    harvest: [7, 9],
    temp: '15–20 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['onion', 'onions', 'oignon', 'oignons', 'cebolla', 'cebollas', '洋葱', 'प्याज', 'بصل', 'cebola', 'лук', 'zwiebel', '玉ねぎ', 'タマネギ', 'cipolla', 'bawang merah', 'bawang bombay'],
  },
  {
    id: 'garlic',
    latin: 'Allium sativum',
    category: 'vegetable',
    art: 'garlic',
    indoor: null,
    outdoor: [10, 11],
    harvest: [6, 8],
    temp: null,
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['garlic', 'ail', 'ajo', '大蒜', '蒜', 'लहसुन', 'ثوم', 'alho', 'чеснок', 'knoblauch', 'ニンニク', 'にんにく', 'aglio', 'bawang putih'],
  },
  {
    id: 'leek',
    latin: 'Allium porrum',
    category: 'vegetable',
    art: 'leek',
    indoor: [2, 3],
    outdoor: [4, 5],
    harvest: [9, 12],
    temp: '16–20 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'hardy',
    aliases: ['leek', 'leeks', 'poireau', 'poireaux', 'puerro', '韭葱', '大葱', 'लीक', 'كراث', 'alho-poró', 'alho-poro', 'порей', 'лук-порей', 'lauch', 'porree', 'リーキ', 'ポロネギ', 'porro', 'daun bawang'],
  },
  {
    id: 'cabbage',
    latin: 'Brassica oleracea',
    category: 'vegetable',
    art: 'cabbage',
    indoor: [2, 4],
    outdoor: [4, 6],
    harvest: [7, 11],
    temp: '15–20 °C',
    sun: 'part_shade',
    water: 'high',
    hardiness: 'hardy',
    aliases: ['cabbage', 'chou', 'choux', 'col', 'repollo', '卷心菜', '甘蓝', '包菜', 'पत्ता गोभी', 'ملفوف', 'كرنب', 'repolho', 'couve', 'капуста', 'kohl', 'weißkohl', 'キャベツ', 'cavolo', 'kubis', 'kol'],
  },
  {
    id: 'broccoli',
    latin: 'Brassica oleracea var. italica',
    category: 'vegetable',
    art: 'broccoli',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [7, 10],
    temp: '16–20 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'half_hardy',
    aliases: ['broccoli', 'brocoli', 'brócoli', 'brocoli', '西兰花', '青花菜', 'ब्रोकोली', 'بروكلي', 'brócolis', 'brocolis', 'брокколи', 'brokkoli', 'ブロッコリー', 'broccolo', 'brokoli'],
  },
  {
    id: 'cauliflower',
    latin: 'Brassica oleracea var. botrytis',
    category: 'vegetable',
    art: 'cauliflower',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [8, 11],
    temp: '16–20 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'half_hardy',
    aliases: ['cauliflower', 'chou-fleur', 'chou fleur', 'coliflor', '花椰菜', '菜花', 'फूलगोभी', 'قرنبيط', 'زهرة', 'couve-flor', 'цветная капуста', 'blumenkohl', 'カリフラワー', 'cavolfiore', 'kembang kol'],
  },
  {
    id: 'corn',
    latin: 'Zea mays',
    category: 'vegetable',
    art: 'corn',
    indoor: [4, 4],
    outdoor: [5, 6],
    harvest: [8, 10],
    temp: '18–24 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'tender',
    aliases: ['corn', 'maize', 'sweet corn', 'maïs', 'mais', 'maíz', '玉米', 'मक्का', 'ذرة', 'milho', 'кукуруза', 'トウモロコシ', 'とうもろこし', 'mais', 'jagung'],
  },
  {
    id: 'turnip',
    latin: 'Brassica rapa',
    category: 'vegetable',
    art: 'turnip',
    indoor: null,
    outdoor: [3, 8],
    harvest: [5, 11],
    temp: null,
    sun: 'part_shade',
    water: 'moderate',
    hardiness: 'hardy',
    aliases: ['turnip', 'navet', 'navets', 'nabo', '芜菁', '萝卜', 'शलजम', 'لفت', 'репа', 'rübe', 'rube', 'カブ', 'かぶ', 'rapa', 'lobak putih'],
  },
  {
    id: 'celery',
    latin: 'Apium graveolens',
    category: 'vegetable',
    art: 'celery',
    indoor: [2, 3],
    outdoor: [4, 5],
    harvest: [8, 11],
    temp: '18–20 °C',
    sun: 'part_shade',
    water: 'high',
    hardiness: 'half_hardy',
    aliases: ['celery', 'céleri', 'celeri', 'apio', '芹菜', '西芹', 'अजवायन का पत्ता', 'सेलेरी', 'كرفس', 'aipo', 'salsão', 'сельдерей', 'sellerie', 'セロリ', 'sedano', 'seledri'],
  },
  {
    id: 'fennel',
    latin: 'Foeniculum vulgare',
    category: 'vegetable',
    art: 'fennel',
    indoor: null,
    outdoor: [4, 7],
    harvest: [7, 10],
    temp: null,
    sun: 'full',
    water: 'moderate',
    hardiness: 'half_hardy',
    aliases: ['fennel', 'fenouil', 'hinojo', '茴香', 'सौंफ', 'شمر', 'funcho', 'erva-doce', 'фенхель', 'fenchel', 'フェンネル', 'finocchio', 'adas'],
  },

  // === HERBS (14) ===
  {
    id: 'coriander',
    latin: 'Coriandrum sativum',
    category: 'herb',
    art: 'coriander',
    indoor: [3, 4],
    outdoor: [4, 8],
    harvest: [6, 10],
    temp: '18–20 °C',
    sun: 'part_shade',
    water: 'moderate',
    hardiness: 'annual',
    aliases: ['coriander', 'cilantro', 'coriandre', '香菜', '芫荽', 'धनिया', 'كزبرة', 'coentro', 'кориандр', 'кинза', 'koriander', 'コリアンダー', 'パクチー', 'coriandolo', 'ketumbar'],
  },
  {
    id: 'basil',
    latin: 'Ocimum basilicum',
    category: 'herb',
    art: 'basil',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [6, 10],
    temp: '20–25 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'tender',
    aliases: ['basil', 'basilic', 'albahaca', '罗勒', '九层塔', 'तुलसी', 'तुलसी (बेसिल)', 'ريحان', 'manjericão', 'manjericao', 'базилик', 'basilikum', 'バジル', 'basilico', 'kemangi', 'selasih'],
  },
  {
    id: 'parsley',
    latin: 'Petroselinum crispum',
    category: 'herb',
    art: 'parsley',
    indoor: [2, 3],
    outdoor: [3, 8],
    harvest: [5, 11],
    temp: '16–20 °C',
    sun: 'part_shade',
    water: 'moderate',
    hardiness: 'hardy',
    aliases: ['parsley', 'persil', 'perejil', '欧芹', '香芹', 'अजमोद', 'पार्सले', 'بقدونس', 'salsa', 'salsinha', 'петрушка', 'petersilie', 'パセリ', 'prezzemolo', 'peterseli'],
  },
  {
    id: 'mint',
    latin: 'Mentha spicata',
    category: 'herb',
    art: 'mint',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [5, 10],
    temp: '18–22 °C',
    sun: 'part_shade',
    water: 'high',
    hardiness: 'hardy',
    aliases: ['mint', 'menthe', 'menta', 'hierbabuena', '薄荷', 'पुदीना', 'نعناع', 'hortelã', 'hortela', 'мята', 'minze', 'pfefferminze', 'ミント', 'menta piperita', 'daun mint'],
  },
  {
    id: 'thyme',
    latin: 'Thymus vulgaris',
    category: 'herb',
    art: 'thyme',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [5, 10],
    temp: '18–20 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['thyme', 'thym', 'tomillo', '百里香', 'थाइम', 'زعتر', 'tomilho', 'тимьян', 'чабрец', 'thymian', 'タイム', 'timo', 'timi'],
  },
  {
    id: 'rosemary',
    latin: 'Salvia rosmarinus',
    category: 'herb',
    art: 'rosemary',
    indoor: [2, 4],
    outdoor: [4, 6],
    harvest: [1, 12],
    temp: '18–22 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['rosemary', 'romarin', 'romero', '迷迭香', 'रोज़मेरी', 'إكليل الجبل', 'حصلبان', 'alecrim', 'розмарин', 'rosmarin', 'ローズマリー', 'rosmarino'],
  },
  {
    id: 'chives',
    latin: 'Allium schoenoprasum',
    category: 'herb',
    art: 'chives',
    indoor: [2, 4],
    outdoor: [3, 6],
    harvest: [4, 10],
    temp: '15–20 °C',
    sun: 'part_shade',
    water: 'moderate',
    hardiness: 'hardy',
    aliases: ['chives', 'chive', 'ciboulette', 'cebollino', '细香葱', '虾夷葱', 'चाइव्स', 'ثوم معمر', 'cebolinha', 'шнитт-лук', 'schnittlauch', 'チャイブ', 'erba cipollina', 'kucai'],
  },
  {
    id: 'dill',
    latin: 'Anethum graveolens',
    category: 'herb',
    art: 'dill',
    indoor: null,
    outdoor: [4, 7],
    harvest: [6, 9],
    temp: null,
    sun: 'full',
    water: 'low',
    hardiness: 'annual',
    aliases: ['dill', 'aneth', 'eneldo', '莳萝', 'सोया', 'डिल', 'شبت', 'endro', 'укроп', 'ディル', 'aneto', 'adas sowa'],
  },
  {
    id: 'sage',
    latin: 'Salvia officinalis',
    category: 'herb',
    art: 'sage',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [5, 10],
    temp: '18–22 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['sage', 'sauge', 'salvia', '鼠尾草', 'सेज', 'مريمية', 'sálvia', 'шалфей', 'salbei', 'セージ', 'salvia officinalis'],
  },
  {
    id: 'oregano',
    latin: 'Origanum vulgare',
    category: 'herb',
    art: 'oregano',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [6, 10],
    temp: '18–22 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['oregano', 'origan', 'orégano', '牛至', 'ओरिगैनो', 'أوريجانو', 'بردقوش', 'orégano', 'orégão', 'орегано', 'душица', 'オレガノ', 'origano'],
  },
  {
    id: 'lavender',
    latin: 'Lavandula angustifolia',
    category: 'herb',
    art: 'lavender',
    indoor: [2, 4],
    outdoor: [4, 6],
    harvest: [6, 8],
    temp: '18–22 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['lavender', 'lavande', 'lavanda', '薰衣草', 'लैवेंडर', 'خزامى', 'لافندر', 'alfazema', 'лаванда', 'lavendel', 'ラベンダー', 'lavanda'],
  },
  {
    id: 'chamomile',
    latin: 'Matricaria chamomilla',
    category: 'herb',
    art: 'chamomile',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [6, 9],
    temp: '18–20 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'annual',
    aliases: ['chamomile', 'camomille', 'manzanilla', '洋甘菊', 'कैमोमाइल', 'بابونج', 'camomila', 'ромашка', 'kamille', 'カモミール', 'camomilla', 'kamomil'],
  },
  {
    id: 'verbena',
    latin: 'Aloysia citrodora',
    category: 'herb',
    art: 'verbena',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [6, 10],
    temp: '20–24 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'half_hardy',
    aliases: ['verbena', 'lemon verbena', 'verveine', 'verbena olorosa', '马鞭草', '柠檬马鞭草', 'वर्बेना', 'لويزة', 'verbena-limão', 'вербена', 'eisenkraut', 'バーベナ', 'レモンバーベナ', 'verbena odorosa'],
  },
  {
    id: 'borage',
    latin: 'Borago officinalis',
    category: 'herb',
    art: 'borage',
    indoor: null,
    outdoor: [4, 6],
    harvest: [6, 9],
    temp: null,
    sun: 'full',
    water: 'low',
    hardiness: 'annual',
    aliases: ['borage', 'bourrache', 'borraja', '琉璃苣', 'बोरेज', 'لسان الثور', 'borragem', 'огуречная трава', 'бораго', 'borretsch', 'ボリジ', 'borragine'],
  },

  // === FRUITS & TROPICALS (12) ===
  {
    id: 'papaya',
    latin: 'Carica papaya',
    category: 'fruit',
    art: 'papaya',
    indoor: [1, 12],
    outdoor: [5, 6],
    harvest: [7, 11],
    temp: '22–28 °C',
    sun: 'full_sheltered',
    water: 'high',
    hardiness: 'frost_free',
    aliases: ['papaya', 'papaye', '木瓜', '番木瓜', 'पपीता', 'بابايا', 'mamão', 'mamao', 'papaia', 'папайя', 'パパイヤ', 'pepaya'],
  },
  {
    id: 'mango',
    latin: "Mangifera indica 'Osteen'",
    category: 'fruit',
    art: 'mango',
    indoor: [1, 12],
    outdoor: [6, 7],
    harvest: [8, 11],
    temp: '20–25 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'frost_free',
    aliases: ['mango', 'mangue', '芒果', 'आम', 'مانجو', 'مانجا', 'manga', 'манго', 'マンゴー', 'mangga'],
  },
  {
    id: 'strawberry',
    latin: 'Fragaria × ananassa',
    category: 'fruit',
    art: 'strawberry',
    indoor: [2, 4],
    outdoor: [4, 6],
    harvest: [5, 9],
    temp: '18–22 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'hardy',
    aliases: ['strawberry', 'strawberries', 'fraise', 'fraises', 'fresa', 'fresas', 'frutilla', '草莓', 'स्ट्रॉबेरी', 'فراولة', 'morango', 'клубника', 'земляника', 'erdbeere', 'イチゴ', 'いちご', 'fragola', 'stroberi'],
  },
  {
    id: 'melon',
    latin: 'Cucumis melo',
    category: 'fruit',
    art: 'melon',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [7, 9],
    temp: '24–28 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'tender',
    aliases: ['melon', 'cantaloupe', 'melón', '甜瓜', '哈密瓜', 'खरबूजा', 'شمام', 'بطيخ أصفر', 'melão', 'melao', 'дыня', 'melone', 'メロン', 'melone'],
  },
  {
    id: 'watermelon',
    latin: 'Citrullus lanatus',
    category: 'fruit',
    art: 'watermelon',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [7, 9],
    temp: '24–28 °C',
    sun: 'full',
    water: 'high',
    hardiness: 'tender',
    aliases: ['watermelon', 'pastèque', 'pasteque', 'sandía', 'sandia', '西瓜', 'तरबूज', 'بطيخ', 'melancia', 'арбуз', 'wassermelone', 'スイカ', 'すいか', 'anguria', 'cocomero', 'semangka'],
  },
  {
    id: 'lemon',
    latin: 'Citrus limon',
    category: 'fruit',
    art: 'lemon',
    indoor: [1, 12],
    outdoor: [5, 6],
    harvest: [11, 3],
    temp: '22–26 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'frost_free',
    aliases: ['lemon', 'citron', 'limón', 'limon', '柠檬', 'नींबू', 'ليمون', 'limão', 'limao', 'лимон', 'zitrone', 'レモン', 'limone', 'jeruk nipis'],
  },
  {
    id: 'orange',
    latin: 'Citrus sinensis',
    category: 'fruit',
    art: 'orange',
    indoor: [1, 12],
    outdoor: [5, 6],
    harvest: [11, 3],
    temp: '22–26 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'frost_free',
    aliases: ['orange', 'naranja', '橙子', '橘子', 'संतरा', 'برتقال', 'laranja', 'апельсин', 'オレンジ', 'arancia', 'jeruk'],
  },
  {
    id: 'avocado',
    latin: 'Persea americana',
    category: 'fruit',
    art: 'avocado',
    indoor: [1, 12],
    outdoor: [5, 6],
    harvest: [10, 2],
    temp: '20–26 °C',
    sun: 'full_sheltered',
    water: 'moderate',
    hardiness: 'frost_free',
    aliases: ['avocado', 'avocat', 'aguacate', 'palta', '牛油果', '鳄梨', 'एवोकाडो', 'أفوكادو', 'abacate', 'авокадо', 'アボカド', 'alpukat'],
  },
  {
    id: 'fig',
    latin: 'Ficus carica',
    category: 'fruit',
    art: 'fig',
    indoor: [2, 4],
    outdoor: [4, 6],
    harvest: [7, 10],
    temp: '20–24 °C',
    sun: 'full_sheltered',
    water: 'low',
    hardiness: 'half_hardy',
    aliases: ['fig', 'figue', 'higo', '无花果', 'अंजीर', 'تين', 'figo', 'инжир', 'feige', 'イチジク', 'fico', 'buah tin', 'ara'],
  },
  {
    id: 'pomegranate',
    latin: 'Punica granatum',
    category: 'fruit',
    art: 'pomegranate',
    indoor: [2, 4],
    outdoor: [5, 6],
    harvest: [9, 11],
    temp: '20–26 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'half_hardy',
    aliases: ['pomegranate', 'grenade', 'granada', '石榴', 'अनार', 'رمان', 'romã', 'roma', 'гранат', 'granatapfel', 'ザクロ', 'melograno', 'delima'],
  },
  {
    id: 'apple',
    latin: 'Malus domestica',
    category: 'fruit',
    art: 'apple',
    indoor: [1, 3],
    outdoor: [3, 5],
    harvest: [8, 11],
    temp: '15–20 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'hardy',
    aliases: ['apple', 'pomme', 'manzana', '苹果', 'सेब', 'تفاح', 'maçã', 'maca', 'яблоня', 'яблоко', 'apfel', 'リンゴ', 'りんご', 'mela', 'apel'],
  },
  {
    id: 'passionfruit',
    latin: 'Passiflora edulis',
    category: 'fruit',
    art: 'passionfruit',
    indoor: [2, 5],
    outdoor: [5, 6],
    harvest: [7, 11],
    temp: '22–28 °C',
    sun: 'full_sheltered',
    water: 'high',
    hardiness: 'frost_free',
    aliases: ['passion fruit', 'passionfruit', 'fruit de la passion', 'maracuya', 'maracuyá', '百香果', 'पैशन फ्रूट', 'باشن فروت', 'maracujá', 'maracuja', 'маракуйя', 'passionsfrucht', 'パッションフルーツ', 'frutto della passione', 'markisa'],
  },

  // === FLOWERS (12) ===
  {
    id: 'sunflower',
    latin: 'Helianthus annuus',
    category: 'flower',
    art: 'sunflower',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [8, 10],
    temp: '18–22 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'annual',
    aliases: ['sunflower', 'tournesol', 'girasol', '向日葵', 'सूरजमुखी', 'عباد الشمس', 'دوار الشمس', 'girassol', 'подсолнух', 'подсолнечник', 'sonnenblume', 'ヒマワリ', 'ひまわり', 'girasole', 'bunga matahari'],
  },
  {
    id: 'poppy',
    latin: 'Papaver rhoeas',
    category: 'flower',
    art: 'poppy',
    indoor: null,
    outdoor: [3, 5],
    harvest: [6, 8],
    temp: null,
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['poppy', 'coquelicot', 'pavot', 'amapola', '虞美人', '罂粟', 'खसखस', 'पोस्ता', 'خشخاش', 'شقائق النعمان', 'papoula', 'мак', 'mohn', 'klatschmohn', 'ポピー', 'papavero', 'bunga poppy'],
  },
  {
    id: 'marigold',
    latin: 'Tagetes patula',
    category: 'flower',
    art: 'marigold',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [6, 10],
    temp: '18–22 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'annual',
    aliases: ['marigold', 'oeillet d inde', "œillet d'inde", 'tagete', 'caléndula', 'tagetes', '万寿菊', 'गेंदा', 'قطيفة', 'cravo-de-defunto', 'бархатцы', 'studentenblume', 'マリーゴールド', 'tagete', 'bunga marigold', 'kenikir'],
  },
  {
    id: 'nasturtium',
    latin: 'Tropaeolum majus',
    category: 'flower',
    art: 'nasturtium',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [6, 10],
    temp: '16–20 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'tender',
    aliases: ['nasturtium', 'capucine', 'capuchina', '旱金莲', 'नस्टर्टियम', 'أبو خنجر', 'capuchinha', 'настурция', 'kapuzinerkresse', 'ナスタチウム', 'nasturzio', 'tropaeolum'],
  },
  {
    id: 'cosmos',
    latin: 'Cosmos bipinnatus',
    category: 'flower',
    art: 'cosmos',
    indoor: [3, 4],
    outdoor: [4, 6],
    harvest: [7, 10],
    temp: '18–22 °C',
    sun: 'full',
    water: 'low',
    hardiness: 'annual',
    aliases: ['cosmos', '波斯菊', '格桑花', 'कॉसमॉस', 'كوزموس', 'космея', 'schmuckkörbchen', 'コスモス', 'cosmea', 'kenikir hias'],
  },
  {
    id: 'zinnia',
    latin: 'Zinnia elegans',
    category: 'flower',
    art: 'zinnia',
    indoor: [3, 4],
    outdoor: [5, 6],
    harvest: [7, 10],
    temp: '20–24 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'annual',
    aliases: ['zinnia', 'zinnias', '百日菊', '百日草', 'ज़िनिया', 'زينيا', 'zínia', 'цинния', 'zinnie', 'ジニア', '百日草', 'zinnia'],
  },
  {
    id: 'sweet_pea',
    latin: 'Lathyrus odoratus',
    category: 'flower',
    art: 'sweet_pea',
    indoor: [2, 3],
    outdoor: [3, 5],
    harvest: [6, 9],
    temp: '15–18 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'half_hardy',
    aliases: ['sweet pea', 'pois de senteur', 'guisante de olor', '香豌豆', 'स्वीट पी', 'بازلاء حلوة', 'ervilha-de-cheiro', 'душистый горошек', 'duftwicke', 'スイートピー', 'pisello odoroso'],
  },
  {
    id: 'cornflower',
    latin: 'Centaurea cyanus',
    category: 'flower',
    art: 'cornflower',
    indoor: null,
    outdoor: [3, 5],
    harvest: [6, 8],
    temp: null,
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['cornflower', 'bleuet', 'aciano', '矢车菊', 'कॉर्नफ्लावर', 'قنطريون', 'centáurea', 'василёк', 'василек', 'kornblume', 'ヤグルマギク', 'fiordaliso'],
  },
  {
    id: 'wildflower',
    latin: 'Wildflower mix',
    category: 'flower',
    art: 'wildflower',
    indoor: null,
    outdoor: [3, 5],
    harvest: [6, 10],
    temp: null,
    sun: 'full',
    water: 'low',
    hardiness: 'hardy',
    aliases: ['wildflower', 'wildflowers', 'fleurs sauvages', 'prairie fleurie', 'mellifères', 'flores silvestres', '野花', 'जंगली फूल', 'أزهار برية', 'полевые цветы', 'wildblumen', '野草の花', 'fiori di campo', 'bunga liar'],
  },
  {
    id: 'dahlia',
    latin: 'Dahlia pinnata',
    category: 'flower',
    art: 'dahlia',
    indoor: [3, 4],
    outdoor: [5, 5],
    harvest: [7, 10],
    temp: '18–22 °C',
    sun: 'full',
    water: 'moderate',
    hardiness: 'tender',
    aliases: ['dahlia', 'dalia', '大丽花', 'डहेलिया', 'داليا', 'dália', 'георгина', 'dahlie', 'ダリア', 'dalia'],
  },
  {
    id: 'lupin',
    latin: 'Lupinus polyphyllus',
    category: 'flower',
    art: 'lupin',
    indoor: [2, 3],
    outdoor: [4, 6],
    harvest: [5, 8],
    temp: '16–20 °C',
    sun: 'part_shade',
    water: 'moderate',
    hardiness: 'hardy',
    aliases: ['lupin', 'lupine', 'altramuz', '鲁冰花', '羽扇豆', 'ल्यूपिन', 'ترمس', 'tremoço', 'люпин', 'lupine', 'ルピナス', 'lupino'],
  },
  {
    id: 'daisy',
    latin: 'Bellis perennis',
    category: 'flower',
    art: 'daisy',
    indoor: [2, 4],
    outdoor: [4, 6],
    harvest: [4, 9],
    temp: '16–20 °C',
    sun: 'part_shade',
    water: 'moderate',
    hardiness: 'hardy',
    aliases: ['daisy', 'pâquerette', 'paquerette', 'marguerite', 'margarita', '雏菊', 'डेज़ी', 'أقحوان', 'margarida', 'маргаритка', 'gänseblümchen', 'デイジー', 'ヒナギク', 'margherita', 'bunga aster'],
  },
]);

/**
 * Unicode accent-folding normalization safe across Latin, Cyrillic, Arabic, Devanagari, CJK.
 */
export function normalizeQuery(str) {
  return String(str ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`".,;:!?()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const EXACT_INDEX = new Map();
const NORMALIZED_ENTRIES = [];

for (const seed of SEEDS_CATALOG) {
  const keys = new Set();
  keys.add(normalizeQuery(seed.id.replace(/_/g, ' ')));
  keys.add(normalizeQuery(seed.latin));
  const latinFirst = seed.latin.split(' ')[0];
  if (latinFirst) keys.add(normalizeQuery(latinFirst));
  for (const alias of seed.aliases) {
    const n = normalizeQuery(alias);
    if (n) keys.add(n);
  }
  const keyList = Array.from(keys);
  for (const k of keyList) {
    if (!EXACT_INDEX.has(k)) EXACT_INDEX.set(k, seed);
  }
  NORMALIZED_ENTRIES.push({ seed, keyList });
}

export function getSeedById(id) {
  return SEEDS_CATALOG.find((s) => s.id === id) || null;
}

/**
 * Match user-typed seed name across all 12 languages + Latin name.
 * Exact match -> prefix match -> word/substring match (strict min length to avoid false positives).
 */
export function matchSeed(rawQuery) {
  const q = normalizeQuery(rawQuery);
  if (!q || q.length < 2) return null;

  // 1. Exact alias or Latin name
  const exact = EXACT_INDEX.get(q);
  if (exact) return exact;

  // 2. Match any alias equal to whole words or unambiguous prefix (>= 4 chars, or >= 2 for CJK/Arabic/Devanagari)
  const hasNonLatin = /[^\u0000-\u024f]/.test(q);
  const minPrefix = hasNonLatin ? 2 : 4;

  // Check if query contains a full alias word (e.g., "Tomate cerise" -> tomato, "Mangifera indica" -> mango)
  let best = null;
  let bestScore = 0;

  for (const { seed, keyList } of NORMALIZED_ENTRIES) {
    for (const k of keyList) {
      if (k.length < 2) continue;
      if (q.includes(k) && k.length > bestScore) {
        // Require word boundary for Latin scripts to prevent "pea" matching "peach"
        if (!/[^\u0000-\u024f]/.test(k)) {
          const re = new RegExp(`(?:^|\\s)${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|\\s)`);
          if (!re.test(q)) continue;
        }
        best = seed;
        bestScore = k.length;
      }
    }
  }
  if (best) return best;

  // 3. Prefix match (e.g., "papay" -> papaya)
  if (q.length >= minPrefix) {
    for (const { seed, keyList } of NORMALIZED_ENTRIES) {
      if (keyList.some((k) => k.startsWith(q))) {
        return seed;
      }
    }
  }

  return null;
}

function formatMonthRange(range, locale) {
  if (!range || !Array.isArray(range) || range.length !== 2) return '';
  const months = locale?.care?.months || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [start, end] = range;
  if (start === 1 && end === 12) return locale?.care?.yearRound || 'Year-round';
  if (start === end) return months[start - 1] || '';
  return `${months[start - 1]} – ${months[end - 1]}`;
}

/**
 * Build localized editable back-card rows matching Papaye_V2.typ structure.
 */
export function formatSeedRows(seed, locale, existingOrigin = '') {
  const f = locale.fields;
  const care = locale.care;
  const rows = [
    { key: 'harvestDate', label: f.harvestDate, value: '', dotted: true },
    { key: 'latinName', label: f.latinName, value: seed ? seed.latin : '', dotted: false },
  ];

  if (existingOrigin) {
    rows.push({ key: 'origin', label: f.origin, value: existingOrigin, dotted: false });
  } else {
    rows.push({ key: 'origin', label: f.origin, value: '', dotted: false });
  }

  if (seed) {
    if (seed.indoor) {
      const m = formatMonthRange(seed.indoor, locale);
      const val = seed.temp ? `${m} (${seed.temp})` : m;
      rows.push({ key: 'sowingIndoor', label: f.sowingIndoor, value: val, dotted: false });
    }
    if (seed.outdoor) {
      rows.push({ key: 'sowingOutdoor', label: f.sowingOutdoor, value: formatMonthRange(seed.outdoor, locale), dotted: false });
    }
    if (seed.harvest) {
      rows.push({ key: 'harvestPeriod', label: f.harvestPeriod, value: formatMonthRange(seed.harvest, locale), dotted: false });
    }
    if (seed.sun && care.sun?.[seed.sun]) {
      rows.push({ key: 'exposure', label: f.exposure, value: care.sun[seed.sun], dotted: false });
    }
    if (seed.water && care.water?.[seed.water]) {
      rows.push({ key: 'water', label: f.water, value: care.water[seed.water], dotted: false });
    }
    if (seed.hardiness && care.hardiness?.[seed.hardiness]) {
      rows.push({ key: 'hardiness', label: f.hardiness, value: care.hardiness[seed.hardiness], dotted: false });
    }
  } else {
    rows.push(
      { key: 'sowingIndoor', label: f.sowingIndoor, value: '', dotted: false },
      { key: 'sowingOutdoor', label: f.sowingOutdoor, value: '', dotted: false },
      { key: 'harvestPeriod', label: f.harvestPeriod, value: '', dotted: false },
      { key: 'exposure', label: f.exposure, value: '', dotted: false },
      { key: 'water', label: f.water, value: '', dotted: false },
    );
  }

  return rows;
}
