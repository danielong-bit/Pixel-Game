import type { AssetRegistry } from './paperBrideStory';

export interface ShopGoodEffect {
  healHp?: number;
  healYang?: number;
  grantTalismans?: number;
  grantTreats?: number;
  bagItemId?: string;
  bagItemName?: string;
  bagItemDesc?: string;
  bagItemIcon?: string;
  clueText?: string;
}

export interface ShopGoodDef {
  id: string;
  name: string;
  price: number;
  tag: string;
  desc: string;
  spiritDesc: string;
  effect: ShopGoodEffect;
}

export interface TownShopDef {
  id: string;
  shopName: string;
  categoryLabel: string;
  bossName: string;
  bossTitle: string;
  bossPortraitKey: keyof AssetRegistry;
  bossDialogueId: string;
  codexId: string;
  backdropUrl: string;
  entityIds: string[];
  linkedRoomId?: string;
  greetingNormal: string;
  greetingSpirit: string;
  goods: ShopGoodDef[];
}

/**
 * All 7 distinct Lingfo Town shops & stalls:
 * 1. 医馆 (百草堂药铺 · 孙大夫)
 * 2. 面店 (深夜茶面摊 · 赵师傅)
 * 3. 包子铺 (王大娘蒸笼包子铺 · 王大娘)
 * 4. 纸扎铺 (红灯纸扎铺 · 孙掌柜)
 * 5. 算命档口 (铁口测字摊 · 袁半仙)
 * 6. 卖报纸的 (灵佛早报摊 · 报童阿明)
 * 7. 卖花的 (水岸花摊 · 卖花姑娘阿莲)
 */
export const TOWN_SHOPS: Record<string, TownShopDef> = {
  shop_apothecary: {
    id: 'shop_apothecary',
    shopName: '百草堂医馆',
    categoryLabel: '医馆 · 草药丹丸',
    bossName: '孙大夫',
    bossTitle: '坐堂老医 · 悬壶问诊',
    bossPortraitKey: 'portrait_dr_sun',
    bossDialogueId: 'npc_dr_sun',
    codexId: 'char_dr_sun',
    backdropUrl: '/assets/mingdeng/shop_apothecary_closeup.jpg',
    entityIds: ['street_apothecary'],
    linkedRoomId: 'apothecary_tea',
    greetingNormal: '姑娘脸色发白，可是受了水巷寒雾？柜上现配的安神散与老姜桂枝汤，挑几贴带着吧。',
    greetingSpirit: '（百格药屉透出陈年草药苦味）医得身病，医不得贪执——这几味清心辟秽药，能护你神智清明。',
    goods: [
      {
        id: 'med_calm_powder',
        name: '安神定魂散',
        price: 2,
        tag: '阳火 +45%',
        desc: '以茯苓、远志与朱砂细研而成的定惊散剂，吞服后立散阴雾悸动。',
        spiritDesc: '能压住灵视过度消耗带来的心神眩晕，稳住提灯阳火。',
        effect: { healYang: 45, bagItemId: 'calm_powder', bagItemName: '安神定魂散', bagItemDesc: '恢复 45% 阳火与理智', bagItemIcon: '/assets/mingdeng/item_calm_powder.png' },
      },
      {
        id: 'med_antidote_pill',
        name: '清心解毒丹',
        price: 3,
        tag: '气血 +60 · 阳火 +20%',
        desc: '百草堂祖传蜜丸，专克古镇湿瘴寒煞与尸毒阴气。',
        spiritDesc: '药丸泛着温润金光，可迅速愈合与煞灵交手所受内伤。',
        effect: { healHp: 60, healYang: 20, bagItemId: 'antidote', bagItemName: '清心解毒丹', bagItemDesc: '恢复 60 气血与 20% 阳火', bagItemIcon: '/assets/mingdeng/item_antidote.png' },
      },
      {
        id: 'med_ginger_soup',
        name: '老姜桂枝热药汤',
        price: 1,
        tag: '气血 +35 · 阳火 +25%',
        desc: '砂锅文火现熬的辛温驱寒汤，喝下一碗四肢回暖。',
        spiritDesc: '温热阳气顺经脉化开，驱散水岸与乱葬岗带来的刺骨阴寒。',
        effect: { healHp: 35, healYang: 25 },
      },
      {
        id: 'med_cinnabar_scroll',
        name: '孙家朱砂镇惊帖',
        price: 4,
        tag: '朱砂黄符 +1',
        desc: '以陈年老朱砂研墨绘成的辟秽镇惊符帖，药铺秘藏防身物。',
        spiritDesc: '可用于古井解封或古寺终局破执，威力胜过寻常符纸。',
        effect: { grantTalismans: 1 },
      },
    ],
  },

  shop_noodle: {
    id: 'shop_noodle',
    shopName: '深夜茶面摊',
    categoryLabel: '面店 · 现煮汤面',
    bossName: '赵师傅',
    bossTitle: '暖灯面档老板 · 手擀宽汤',
    bossPortraitKey: 'portrait_zhao_noodle',
    bossDialogueId: 'npc_zhao_noodle',
    codexId: 'char_zhao_noodle',
    backdropUrl: '/assets/mingdeng/noodle_stall_boss.jpg',
    entityIds: ['noodle'],
    linkedRoomId: 'noodle_stall',
    greetingNormal: '夜深露重，来碗滚烫阳春面或红油焖肉面吧！顺便给你的黑猫带包干烤小鱼干。',
    greetingSpirit: '（铜锅蒸腾着浓白执念雾）吃了这碗面，就不用再为外头的生计奔波了……至少先暖暖身子吧。',
    goods: [
      {
        id: 'noodle_yangchun',
        name: '江南阳春细面',
        price: 1,
        tag: '气血 +60',
        desc: '猪油葱花清汤细面，面条筋道爽滑，最抚深夜赶路人。',
        spiritDesc: '虽沾染几分旧梦微凉，仍能实打实补足奔走耗去的体力。',
        effect: { healHp: 60 },
      },
      {
        id: 'noodle_braised_pork',
        name: '红油苏式焖肉面',
        price: 2,
        tag: '气血回满 · 阳火 +30%',
        desc: '文火焖透的五花方肉融进浓汤，配红油香醋，一口回魂。',
        spiritDesc: '浓烈烟火气驱散长街寒雾，气血直满、阳火大涨。',
        effect: { healHp: 120, healYang: 30 },
      },
      {
        id: 'noodle_ginger_tea',
        name: '老火驱寒姜茶',
        price: 1,
        tag: '阳火 +40%',
        desc: '红糖老姜现煮热茶，辛香微甜，喝罢耳目一清。',
        spiritDesc: '辛辣暖意稳住提灯心神，延长黑猫灵视探查时间。',
        effect: { healYang: 40, bagItemId: 'tea', bagItemName: '老火姜茶', bagItemDesc: '恢复 40% 阳火与理智', bagItemIcon: '/assets/mingdeng/item_tea.png' },
      },
      {
        id: 'noodle_dried_fish',
        name: '干烤运河小鱼干',
        price: 1,
        tag: '小鱼干 +1（喂黑猫）',
        desc: '炭火烘干的江南银鱼干，咸香酥脆，黑猫闻到就蹭裤脚。',
        spiritDesc: '喂给通灵黑猫可瞬间补满阳火与灵视感应。',
        effect: { grantTreats: 1 },
      },
    ],
  },

  shop_baozi: {
    id: 'shop_baozi',
    shopName: '王大娘蒸笼包子铺',
    categoryLabel: '包子铺 · 现蒸笼屉',
    bossName: '王大娘',
    bossTitle: '北街早点夜宵老板娘',
    bossPortraitKey: 'portrait_baozi_wang',
    bossDialogueId: 'npc_baozi_wang',
    codexId: 'char_baozi_wang',
    backdropUrl: '/assets/mingdeng/boss_baozi_wang.jpg',
    entityIds: ['street_baozi_shop'],
    greetingNormal: '刚出笼的大肉包、蟹粉小笼和石磨热豆浆！闺女别客气，趁热挑两样揣怀里暖手。',
    greetingSpirit: '（蒸笼白雾里隐约回荡着民国饥年祈愿声）吃饱了才不慌神……大娘给你多装两个热乎的。',
    goods: [
      {
        id: 'baozi_pork_soup',
        name: '鲜肉灌汤大包',
        price: 1,
        tag: '气血 +50',
        desc: '皮薄褶细的现蒸鲜肉大包，咬开一汪醇厚肉汁，满口喷香。',
        spiritDesc: '扑面烟火气能暂时隔绝古镇死寂，恢复精力。',
        effect: { healHp: 50 },
      },
      {
        id: 'baozi_lotus_veg',
        name: '素菜莲蓉斋包',
        price: 1,
        tag: '阳火 +35%',
        desc: '青菜香菇配细腻白莲蓉，清甜不腻，古寺香客最爱带在路上。',
        spiritDesc: '莲子清心，服后可安抚因直视异象产生的理智动摇。',
        effect: { healYang: 35 },
      },
      {
        id: 'baozi_crab_xiaolong',
        name: '江南蟹粉小笼（一笼）',
        price: 3,
        tag: '气血与阳火全满',
        desc: '王大娘压箱底的江南名点，金黄蟹油鲜透笼屉，配镇江老醋一绝。',
        spiritDesc: '至鲜至暖的人间至味，一笼下肚气血与灯火尽数回满！',
        effect: { healHp: 150, healYang: 100 },
      },
      {
        id: 'baozi_soy_milk',
        name: '石磨热豆浆',
        price: 1,
        tag: '气血 +20 · 阳火 +25%',
        desc: '清晨现磨煮沸的浓稠热豆浆，捧在手里暖彻指尖。',
        spiritDesc: '温润豆香散去夜露湿寒，让脚步更加轻盈沉稳。',
        effect: { healHp: 20, healYang: 25 },
      },
    ],
  },

  shop_paper: {
    id: 'shop_paper',
    shopName: '红灯纸扎铺',
    categoryLabel: '纸扎铺 · 香烛法物',
    bossName: '孙掌柜',
    bossTitle: '扎纸老匠 · 阴阳白事',
    bossPortraitKey: 'portrait_sun_paper',
    bossDialogueId: 'npc_sun_paper',
    codexId: 'char_sun_paper',
    backdropUrl: '/assets/map_paper_shop.jpg',
    entityIds: ['street_to_paper_shop', 'paper_shop_counter'],
    linkedRoomId: 'paper_shop',
    greetingNormal: '红烛、线香、引路灯油一应俱全。姑娘夜行灵佛镇，带两根红烛和替身纸符总没坏处。',
    greetingSpirit: '（孙掌柜纸片般的指节轻轻敲着柜台）人用阳火，鬼用纸灯……你要买哪一样？',
    goods: [
      {
        id: 'paper_red_candle',
        name: '长明红烛',
        price: 2,
        tag: '阳火 +50%',
        desc: '蜂蜡掺朱砂浇铸的守夜红烛，阴风吹不灭，可照亮幽暗长巷。',
        spiritDesc: '烛焰在灵视下呈澄金色，能迅速补足提灯阳火。',
        effect: { healYang: 50, bagItemId: 'candle', bagItemName: '长明红烛', bagItemDesc: '恢复 50% 阳火与照明', bagItemIcon: '/assets/mingdeng/item_candle.png' },
      },
      {
        id: 'paper_lamp_oil',
        name: '精炼引路灯油',
        price: 2,
        tag: '阳火回满 · 气血 +30',
        desc: '清亮桐油与柏子油调和的上等灯油，注入油灯后明光大盛。',
        spiritDesc: '让林小盏的明灯火芯瞬间复燃至 100%，驱散暗影。',
        effect: { healHp: 30, healYang: 100, bagItemId: 'lamp_oil', bagItemName: '引路灯油', bagItemDesc: '阳火回满并恢复 30 气血', bagItemIcon: '/assets/mingdeng/item_lamp_oil.png' },
      },
      {
        id: 'paper_soul_incense',
        name: '镇魂线香（三支）',
        price: 2,
        tag: '朱砂黄符 +1',
        desc: '檀木灰配安息香搓成的民俗老香，祭碑拜佛皆宜。',
        spiritDesc: '点燃后青烟笔直不散，可压制怨煞、化作一道护身镇符。',
        effect: { grantTalismans: 1, bagItemId: 'incense', bagItemName: '镇魂线香', bagItemDesc: '增加 1 道护身符力', bagItemIcon: '/assets/mingdeng/item_incense.png' },
      },
      {
        id: 'paper_substitute_charm',
        name: '替身平安纸符',
        price: 3,
        tag: '朱砂黄符 +2',
        desc: '红纸朱砂精剪的平安替身剪纸，民间传言可替旅人挡去两重灾厄。',
        spiritDesc: '纸人代受煞气反噬，令你手头多出两张强力镇魂符。',
        effect: { grantTalismans: 2 },
      },
    ],
  },

  shop_fortune: {
    id: 'shop_fortune',
    shopName: '铁口测字算命摊',
    categoryLabel: '算命档口 · 灵签八卦',
    bossName: '袁半仙',
    bossTitle: '街头卦师 · 铁口直断',
    bossPortraitKey: 'portrait_fortune_yuan',
    bossDialogueId: 'npc_fortune_yuan',
    codexId: 'char_fortune_yuan',
    backdropUrl: '/assets/mingdeng/boss_fortune_yuan.jpg',
    entityIds: ['street_fortune_stall'],
    greetingNormal: '测字问津、摇签解惑、桃木八卦辟邪！姑娘印堂虽有迷雾，却隐含一线生机，来抽一签？',
    greetingSpirit: '（竹签筒自行轻颤）满镇尽困极乐笼，唯有执灯人能破局。挑样法物傍身吧。',
    goods: [
      {
        id: 'fortune_divination_stick',
        name: '摇筒求灵签（解镇中凶吉）',
        price: 1,
        tag: '解谜秘签 · 阳火 +25%',
        desc: '摇出一支竹签，由袁半仙当场解出当前困局与破封方位的玄机。',
        spiritDesc: '签文直指灵佛镇核心机关与血封所在，并令心神豁然开朗。',
        effect: {
          healYang: 25,
          clueText: '【袁半仙解签 · 上平破执签】“贰叁柒开百草匣，红线朱砂识纸人；铁钥启校后幽宅，渡执醒破古井封！”',
        },
      },
      {
        id: 'fortune_peach_talisman',
        name: '桃木八卦镇宅符',
        price: 3,
        tag: '朱砂黄符 +1 · 阳火 +35%',
        desc: '雷击桃木薄片朱砂绘八卦，佩身可破邪祟障眼法。',
        spiritDesc: '在古寺与乱葬岗间行走时能稳护阳火，并增一张破执符咒。',
        effect: { grantTalismans: 1, healYang: 35 },
      },
      {
        id: 'fortune_brass_compass',
        name: '古铜定魂小罗盘',
        price: 4,
        tag: '阳火全满 · 朱砂黄符 +1',
        desc: '民国风水老铜盘，磁针即便在浓雾鬼打墙中也能死死指向正东古寺。',
        spiritDesc: '铜盘嗡鸣定住周身气场，阳火瞬间盈满且获赠一张镇魂符。',
        effect: { healYang: 100, grantTalismans: 1 },
      },
      {
        id: 'fortune_word_scroll',
        name: '朱砂测字红笺（测「明」字）',
        price: 1,
        tag: '民俗判词 · 气血 +30',
        desc: '提笔沾朱砂在红笺上写下一字，听袁半仙拆解“日月同明”之理。',
        spiritDesc: '“日为表界暖阳，月为里界幽影，日月相照方见真——切莫以怨破执，当以灯引醒。”',
        effect: {
          healHp: 30,
          clueText: '【测字判词 · 明】“左日右月，表里同观；愿力若成执，极乐亦成牢，唯有明灯可照迷梦。”',
        },
      },
    ],
  },

  shop_news: {
    id: 'shop_news',
    shopName: '灵佛早报摊',
    categoryLabel: '报摊 · 晚报号外',
    bossName: '报童阿明',
    bossTitle: '街头报童 · 镇史号外',
    bossPortraitKey: 'portrait_newsboy_aming',
    bossDialogueId: 'npc_newsboy_aming',
    codexId: 'char_newsboy_aming',
    backdropUrl: '/assets/mingdeng/boss_newsboy_aming.jpg',
    entityIds: ['street_news_stand'],
    greetingNormal: '卖报卖报！今日号外、民国旧报、水巷寻人启事全在这儿，一两个铜钱就能摸清整座灵佛镇的底细！',
    greetingSpirit: '（墨香混着潮旧纸味）姐姐快看报纸上的日期——全都是民国廿三年七月，从没翻过页！',
    goods: [
      {
        id: 'news_evening_extra',
        name: '《灵佛晚报 · 今日号外》',
        price: 1,
        tag: '失联报道 · 阳火 +20%',
        desc: '头版印着“网红古佛灵验异常，数名外乡旅人进镇后音讯全无”。',
        spiritDesc: '背面夹着几行铅字秘闻：“归路被雾吞噬者，先往百草堂与纸扎铺寻旧物。”',
        effect: {
          healYang: 20,
          clueText: '【灵佛晚报号外】“近期多名失意旅人慕名来灵佛镇许愿，进镇后手机失灵再未现身；唯有提灯持清醒念者，方见牌坊下民国旧碑。”',
        },
      },
      {
        id: 'news_republic_clipping',
        name: '《民国廿三年旧报残张》',
        price: 2,
        tag: '镇史密闻 · 阳火 +30%',
        desc: '边缘焦黄的民国二十三年七月旧报，记载了灵佛古寺香火鼎盛到一夜空城的前因。',
        spiritDesc: '报角印着智净法师最后一句受访录：“大殿泥胎之下非真佛，乃贪愿所养之执灵！”',
        effect: {
          healYang: 30,
          clueText: '【民国廿三年七月旧报】“古寺香客日夜许下暴富长生愿，智净法师闭寺锁后院古井，叹曰：‘贰叁年柒月，愿力反噬，满镇入梦！’”',
        },
      },
      {
        id: 'news_missing_booklet',
        name: '《水巷失踪寻人启事集》',
        price: 2,
        tag: '乱葬岗线索 · 气血 +35',
        desc: '阿明亲手装订的寻人启事合集，上面印着许多被雨水晕糊的旧黑白肖像。',
        spiritDesc: '翻开末页赫然写着：“过水巷三座石拱桥至南岸荒山乱葬岗，碑上模糊瓷照正是当年全镇故人。”',
        effect: {
          healHp: 35,
          healYang: 20,
          clueText: '【水巷寻人启事集】“南岸三桥之外的乱葬岗合葬冢，埋着民国廿三年满镇旧人；唯林家老宅祠堂仍留着未抹去姓氏的牌位。”',
        },
      },
      {
        id: 'news_folklore_digest',
        name: '江南风物剪报小册',
        price: 1,
        tag: '阳火 +25%',
        desc: '收录江南石拱桥、乌篷渡口与古寺旧闻的随身剪贴本。',
        spiritDesc: '字里行间的清醒笔墨，帮你抵御古镇无休止的循环催眠。',
        effect: { healYang: 25 },
      },
    ],
  },

  shop_flower: {
    id: 'shop_flower',
    shopName: '水岸花摊',
    categoryLabel: '花摊 · 江南鲜花香草',
    bossName: '卖花姑娘 · 阿莲',
    bossTitle: '江南水岸花农 · 玉兰青莲',
    bossPortraitKey: 'portrait_flower_lian',
    bossDialogueId: 'npc_flower_lian',
    codexId: 'char_flower_lian',
    backdropUrl: '/assets/mingdeng/boss_flower_lian.jpg',
    entityIds: ['street_flower_stall'],
    greetingNormal: '刚带着晨露采来的白玉兰、运河并蒂青莲、端午艾草束和干桂花香囊，过桥前挑一束吧姐姐！',
    greetingSpirit: '（水岸青莲在黑雾里泛起洁净柔光）南岸乱葬岗阴气重，带上艾草和青莲，别让迷雾擦掉你的记忆。',
    goods: [
      {
        id: 'flower_magnolia',
        name: '江南白玉兰枝',
        price: 1,
        tag: '阳火 +35%',
        desc: '以细铜丝扎成双瓣的江南白玉兰，别于衣襟清香沁脾。',
        spiritDesc: '素净花香驱散香灰浊气，瞬间提振理智与阳火。',
        effect: { healYang: 35 },
      },
      {
        id: 'flower_twin_lotus',
        name: '运河并蒂青莲',
        price: 2,
        tag: '气血 +50 · 阳火 +50%',
        desc: '盛开在江南古桥水畔的并蒂青莲，出淤泥而不染执念。',
        spiritDesc: '莲瓣清辉洗去阴雾疲惫，令气血与阳火大幅恢复。',
        effect: { healHp: 50, healYang: 50 },
      },
      {
        id: 'flower_mugwort_bundle',
        name: '端午驱邪艾草束',
        price: 2,
        tag: '朱砂黄符 +1 · 阳火 +25%',
        desc: '红绳捆扎的陈年艾叶与菖蒲束，江南人家过桥避秽必备。',
        spiritDesc: '艾草辛烈阳气可化作一道护身辟邪之力（朱砂黄符 +1）。',
        effect: { grantTalismans: 1, healYang: 25 },
      },
      {
        id: 'flower_osmanthus_sachet',
        name: '干桂花安神香囊',
        price: 3,
        tag: '气血与阳火全满',
        desc: '苏绣青布小囊装满金桂花干与安神草木，余香经久不散。',
        spiritDesc: '温甜桂香唤醒现世暖意，彻底驱散惊恐，气血与阳火回满 100%！',
        effect: { healHp: 150, healYang: 100 },
      },
    ],
  },
};

export function findShopByEntityId(entityId: string): TownShopDef | null {
  for (const shop of Object.values(TOWN_SHOPS)) {
    if (shop.entityIds.includes(entityId)) return shop;
  }
  return null;
}

export function findShopByRoomId(roomId: string): TownShopDef | null {
  for (const shop of Object.values(TOWN_SHOPS)) {
    if (shop.linkedRoomId === roomId) return shop;
  }
  return null;
}
