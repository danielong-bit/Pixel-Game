/**
 * ============================================================================
 * 《明灯传 · 极乐之梦》（灵佛镇）统一世界观、五幕解谜、NPC 与作画图鉴配置表
 * ----------------------------------------------------------------------------
 * 所有剧本台词、道具描述、人物档案、场景考据及美术路径均集中于此。
 * 后续替换正式立绘、场景作画或 UI 时，可直接修改此处或向
 * window.PAPER_BRIDE_ASSET_OVERRIDES 写入覆盖路径，无需改动底层逻辑。
 * ============================================================================
 */

export interface AssetRegistry {
  portrait_protagonist: string;
  portrait_black_cat: string;
  portrait_sun_paper: string;
  portrait_zhao_noodle: string;
  portrait_monk_zhijing: string;
  portrait_geng_watchman: string;
  portrait_school_teacher: string;
  portrait_student_liang: string;
  portrait_dr_sun: string;
  portrait_boatman_jiang: string;
  portrait_gu_elder: string;
  portrait_baozi_wang: string;
  portrait_fortune_yuan: string;
  portrait_newsboy_aming: string;
  portrait_flower_lian: string;
  room_gate_arch: string;
  room_apothecary_tea: string;
  room_noodle_stall: string;
  room_vending_alley: string;
  room_lin_residence: string;
  room_lin_inner_room: string;
  room_paper_shop: string;
  room_school_classroom: string;
  room_mystery_house: string;
  room_temple_inner: string;
  room_temple_backyard: string;
  room_temple_buddha: string;
  room_graveyard_tomb: string;
}

export const DEFAULT_PAPER_BRIDE_ASSETS: AssetRegistry = {
  portrait_protagonist: '/assets/mingdeng/lin_halfbody.png',
  portrait_black_cat: '/assets/mingdeng/black_cat_spirit.jpg',
  portrait_sun_paper: '/assets/mingdeng/npc_sun_normal.png',
  portrait_zhao_noodle: '/assets/mingdeng/npc_zhao_normal.png',
  portrait_monk_zhijing: '/assets/mingdeng/npc_monk_normal.png',
  portrait_geng_watchman: '/assets/mingdeng/npc_geng_normal.png',
  portrait_school_teacher: '/assets/mingdeng/npc_shen_normal.png',
  portrait_student_liang: '/assets/mingdeng/npc_liang_normal.png',
  portrait_dr_sun: '/assets/mingdeng/npc_doctor_normal.png',
  portrait_boatman_jiang: '/assets/mingdeng/npc_jiang_normal.png',
  portrait_gu_elder: '/assets/mingdeng/npc_gu_normal.png',
  portrait_baozi_wang: '/assets/mingdeng/boss_baozi_wang.jpg',
  portrait_fortune_yuan: '/assets/mingdeng/boss_fortune_yuan.jpg',
  portrait_newsboy_aming: '/assets/mingdeng/boss_newsboy_aming.jpg',
  portrait_flower_lian: '/assets/mingdeng/boss_flower_lian.jpg',
  room_gate_arch: './assets/map_gate.jpg',
  room_apothecary_tea: '/assets/mingdeng/shop_apothecary_closeup.jpg',
  room_noodle_stall: '/assets/mingdeng/noodle_stall_boss.jpg',
  room_vending_alley: './assets/map_back_alley.jpg',
  room_lin_residence: '/assets/mingdeng/lin_ancestral_manor.jpg',
  room_lin_inner_room: '/assets/mingdeng/lin_ancestral_manor.jpg',
  room_paper_shop: './assets/map_paper_shop.jpg',
  room_school_classroom: './assets/map_school_hall.jpg',
  room_mystery_house: './assets/map_house.jpg',
  room_temple_inner: './assets/map_inner_courtyard.jpg',
  room_temple_backyard: './assets/map_courtyard.jpg',
  room_temple_buddha: './assets/temple_stage_0.jpg',
  room_graveyard_tomb: '/assets/mingdeng/gravestone_blurred_photo.jpg',
};

export const ELDRITCH_PORTRAIT_ASSETS: Partial<Record<keyof AssetRegistry, string>> = {
  portrait_sun_paper: '/assets/mingdeng/npc_sun_eldritch.png',
  portrait_zhao_noodle: '/assets/mingdeng/npc_zhao_eldritch.png',
  portrait_monk_zhijing: '/assets/mingdeng/npc_monk_eldritch.png',
  portrait_geng_watchman: '/assets/mingdeng/npc_geng_eldritch.png',
  portrait_school_teacher: '/assets/mingdeng/npc_school_eldritch.png',
};

export const PROTAGONIST_FORM_ASSETS: Record<'normal' | 'drained' | 'eldritch' | 'turnaround', string> = {
  normal: '/assets/mingdeng/lin_full_default.png',
  drained: '/assets/mingdeng/lin_outfit_rain.png',
  eldritch: '/assets/mingdeng/lin_outfit_ritual.png',
  turnaround: '/assets/aistudio/image_e6d7eb5c.png',
};

export function registerBundledPaperBrideAssets(partial: Partial<AssetRegistry>): void {
  Object.assign(DEFAULT_PAPER_BRIDE_ASSETS, partial);
}

export function resolveAsset(key: keyof AssetRegistry): string {
  const overrides =
    typeof window !== 'undefined'
      ? (window as unknown as { PAPER_BRIDE_ASSET_OVERRIDES?: Partial<AssetRegistry> })
          .PAPER_BRIDE_ASSET_OVERRIDES
      : undefined;
  return overrides?.[key] || DEFAULT_PAPER_BRIDE_ASSETS[key];
}

export function resolveEldritchPortrait(key: keyof AssetRegistry): string | null {
  return ELDRITCH_PORTRAIT_ASSETS[key] || null;
}

export const STORY_META = {
  seriesTitle: '明灯传',
  gameTitle: '明灯传 · 极乐之梦',
  townName: '灵佛镇',
  subtitle: '愿力若成执，极乐亦成牢；明灯照迷梦，破执方见真。',
  protagonistName: '林小盏',
  protagonistTitle: '失业旅人 · 提灯者',
  blackCatName: '黑猫',
  blackCatTitle: '通灵黑猫 · 灵视媒介',
  historicalDate: '民国年间 · 灵佛镇极乐旧梦',
};

export interface PuzzleItemDef {
  id: string;
  act: 1 | 2 | 3 | 4 | 5;
  name: string;
  shortName: string;
  icon: string;
  iconUrl?: string;
  category: 'quest' | 'consumable';
  rarity: string;
  description: string;
  lore: string;
  spiritNote: string;
  codexId: string;
}

export const PUZZLE_ITEMS: Record<string, PuzzleItemDef> = {
  wish_page: {
    id: 'wish_page',
    act: 1,
    name: '《民国许愿残页》',
    shortName: '许愿残页',
    icon: '页',
    category: 'quest',
    rarity: '第一幕线索',
    description: '在百草堂药铺账本与阴暗小巷墙铭间拼凑出的民国旧纸，字迹焦黄泛潮。',
    lore: '“求财、求官、求不病不死——整座灵佛镇都在向那尊假佛投喂贪念。当年锁住学堂后院禁地的铁钥匙，就藏在家门口旁的纸扎铺。”',
    spiritNote: '灵视下页背渗出暗红指印：指向南边【林家老宅】与【纸扎铺】。',
    codexId: 'scene_apothecary_tea',
  },
  cracked_tablet: {
    id: 'cracked_tablet',
    act: 2,
    name: '裂纹牌位',
    shortName: '裂纹牌位',
    icon: '牌',
    category: 'quest',
    rarity: '第二幕关键证物',
    description: '自林家老宅堂屋供桌暗格取出的裂纹木牌位，背面刻着民国年间被抹去的名字。',
    lore: '牌位裂缝里夹着一缕香灰——凡人在世各有苦乐与名姓，被抹去姓名与痛苦的“极乐”只是空壳。终局破执时可唤醒假佛对众生本相的记忆。',
    spiritNote: '灵视下裂纹中透出微弱暖光，似与大雄宝殿的执念核心共鸣。',
    codexId: 'scene_lin_residence',
  },
  rusty_iron_key: {
    id: 'rusty_iron_key',
    act: 2,
    name: '生锈铁钥匙',
    shortName: '铁钥匙',
    icon: '钥',
    iconUrl: '/assets/mingdeng/item_iron_key.png',
    category: 'quest',
    rarity: '第二幕关键证物',
    description: '识破纸扎铺虚实倒错后，从活体纸人袖口落下的沉重铁钥匙，满是铁锈与朱砂痕。',
    lore: '匙柄刻着“学堂后院”四字——智净法师当年锁住校园尽头那扇【封锁铁门】，只为不让怪物毁掉他留下的手记。',
    spiritNote: '可用于打开【灵佛学堂 · 教学楼走廊】尽头的【封锁铁门】，进入【神秘房子】。',
    codexId: 'scene_paper_shop',
  },
  cinnabar_talisman: {
    id: 'cinnabar_talisman',
    act: 2,
    name: '朱砂黄符',
    shortName: '朱砂黄符',
    icon: '符',
    iconUrl: '/assets/mingdeng/item_talisman.png',
    category: 'consumable',
    rarity: '民俗法器',
    description: '以陈年朱砂手绘的镇执黄符，可压制古井血符封印，亦可破除假佛执念护壁。',
    lore: '并非用来怨恨诛杀，而是“镇念定心”之符——驱散痴缠的执念迷雾，令迷失者重见清明。',
    spiritNote: '在【古寺后院古井】解血封 2/3 与【大雄宝殿】破执终局中皆须使用。',
    codexId: 'scene_paper_shop',
  },
  annotated_sutra: {
    id: 'annotated_sutra',
    act: 3,
    name: '带批注的残破佛经',
    shortName: '批注佛经',
    icon: '经',
    category: 'quest',
    rarity: '第三幕核心线索',
    description: '智净法师藏于神秘房子暗格的半卷佛经，页边密密麻麻写满蝇头批注。',
    lore: '眉批赫然写道：“极乐在心，非是困人于雾。心净则国土净，它初生灵智，终究听岔了……”',
    spiritNote: '大雄宝殿终局中，唯有以和尚亲笔经义点破“强囚非慈悲”，方能彻底化解执念。',
    codexId: 'scene_mystery_house',
  },
  monk_diary: {
    id: 'monk_diary',
    act: 3,
    name: '和尚悔恨手记',
    shortName: '悔恨手记',
    icon: '记',
    category: 'quest',
    rarity: '第三幕核心线索',
    description: '染着暗褐血迹的民国线装日记残页，记录了灵佛镇毁灭的完整真相。',
    lore: '智净孤寂半生，将初开灵智的奇异怪物当成旧友，日日教它诵经并让它假扮佛像。全镇贪欲投喂令它歪解极乐；和尚拼死阻拦反被视为背叛，最终全镇覆灭，和尚沦为雾中一员却仍守着清醒。',
    spiritNote: '末页记载着古寺后院古井血符的三字破封口诀：「一念渡（渡）→ 二念执（执）→ 三念醒（醒）」。',
    codexId: 'char_monk_zhijing',
  },
  temple_guide_incense: {
    id: 'temple_guide_incense',
    act: 3,
    name: '古寺破封指引与残香',
    shortName: '破封残香',
    icon: '香',
    category: 'quest',
    rarity: '第三幕核心线索',
    description: '用经纸包裹的三支民国旧残香，附有智净法师手绘的古寺内院与后院通路图。',
    lore: '“于内院青铜香炉燃此残香，借黑猫灵视观青烟所指，月洞门暗纹自现，可入后院古井。”',
    spiritNote: '携此残香前往【灵佛古寺 · 内院】，点燃青铜香炉即可开启通往后院的通路。',
    codexId: 'scene_temple_inner',
  },
  backyard_seal_token: {
    id: 'backyard_seal_token',
    act: 4,
    name: '古井破执木鱼',
    shortName: '破执木鱼',
    icon: '鱼',
    category: 'quest',
    rarity: '第四幕关键信物',
    description: '破除后院古井血符封印后自井壁暗龛取出的旧木鱼，叩之有清亮回音。',
    lore: '智净法师当年教怪物念经时所敲之物。木鱼响起，大雄宝殿的正殿铜锁随之松动。',
    spiritNote: '血封已破 2/3，正殿大门已开——前往【大雄宝殿 · 佛像前】迎接终局。',
    codexId: 'scene_temple_backyard',
  },
  bright_lantern_heart: {
    id: 'bright_lantern_heart',
    act: 5,
    name: '明灯愿芯',
    shortName: '明灯愿芯',
    icon: '灯',
    category: 'quest',
    rarity: '第五幕终局印记',
    description: '执念化解、极乐梦境崩散后，留在林小盏油灯中的一缕澄澈暖火。',
    lore: '哪怕黑夜再深、执念再重，只要心中还留着一盏灯，人就有方向与走出来的希望。——《明灯传》第一盏灯。',
    spiritNote: '极乐梦醒，阴雾已散。',
    codexId: 'scene_temple_buddha',
  },
};

export interface DialogueLine {
  speaker: 'left' | 'right';
  speakerName: string;
  normalText: string;
  spiritText?: string;
  eldritchText?: string;
  emotion?: string;
}

export interface SpotlightDialogueDef {
  id: string;
  npcId: string;
  npcName: string;
  npcRole: string;
  npcRoleSpirit: string;
  npcRoleEldritch: string;
  npcPortraitKey: keyof AssetRegistry;
  codexId?: string;
  unlockSpiritOnFinish?: boolean;
  lines: DialogueLine[];
}

export const SPOTLIGHT_DIALOGUES: Record<string, SpotlightDialogueDef> = {
  intro_arrival: {
    id: 'intro_arrival',
    npcId: 'black_cat',
    npcName: STORY_META.blackCatName,
    npcRole: '林小盏的黑猫 · 敏锐示警',
    npcRoleSpirit: '通灵黑猫 · 灵视已开',
    npcRoleEldritch: '通灵黑猫 · 护主破妄',
    npcPortraitKey: 'portrait_black_cat',
    codexId: 'char_black_cat',
    unlockSpiritOnFinish: true,
    lines: [
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '刚经历失业，整个人迷茫得不行。在网上刷到“灵佛镇的古佛极灵、有求必应”，想着带黑猫来散散心、顺便拜拜佛……',
        spiritText: '刚才还挂着网红打卡牌的街道，怎么瞬间变成了民国废墟……归路全被浓雾吞了！',
      },
      {
        speaker: 'right',
        speakerName: STORY_META.blackCatName,
        normalText: '（平日温顺的黑猫猛地弓背炸毛，竖瞳死死锁住空无一人的街角，发出低沉警告般的呜咽。）',
        spiritText: '喵——！（黑猫眼中泛起幽青微光，替你撕开“网红古镇”的虚妄滤镜。）',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '手机彻底没信号了，镇子死寂得反常，也没有其他游客……进来的人，好像都出不去了。',
        spiritText: '那些镇民的脸色全青白得吓人，眼窝凹陷……看来这座灵佛镇，早就藏着天大的秘密。',
      },
      {
        speaker: 'right',
        speakerName: STORY_META.blackCatName,
        normalText: '【提示】已借黑猫开启【灵视】：按 [Q] 可随时在表世界与阴雾里世界间切换；点击大街建筑进入《纸嫁衣》特写调查，按 [B] 随时查阅图鉴与背包。',
        spiritText: '【提示】灵视已启！先调查百草堂药铺、茶面摊与阴暗小巷，寻找《民国许愿残页》的线索。',
      },
    ],
  },

  cat_alley: {
    id: 'cat_alley',
    npcId: 'black_cat',
    npcName: STORY_META.blackCatName,
    npcRole: '通灵黑猫 · 灵视媒介',
    npcRoleSpirit: '通灵黑猫 · 阴阳视界',
    npcRoleEldritch: '通灵黑猫 · 破执引路',
    npcPortraitKey: 'portrait_black_cat',
    codexId: 'char_black_cat',
    unlockSpiritOnFinish: true,
    lines: [
      {
        speaker: 'right',
        speakerName: STORY_META.blackCatName,
        normalText: '喵呜……（黑猫轻蹭你的裤脚，随后抬头望向东边红墙高耸的灵佛古寺，尾巴僵直。）',
        spiritText: '喵——！（黑猫双瞳倒映出整座灵佛镇上空盘踞的淡红执念雾气，全部汇向大雄宝殿。）',
        eldritchText: '（黑猫毫不退缩地挡在你身前，金绿瞳孔在飘落的黑灰中如一点不灭的灯芯。）',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '别怕，有你在我身边呢。顺着你的视线，我们一定能弄清楚这座镇子到底怎么回事，找到出去的路。',
        spiritText: '原来不是恶鬼吃人那么简单……黑猫看到的，是整座镇子被困在民国旧梦里的执念。',
      },
    ],
  },

  npc_sun_paper: {
    id: 'npc_sun_paper',
    npcId: 'sun_paper',
    npcName: '孙掌柜',
    npcRole: '纸扎铺老板 · 表界常态',
    npcRoleSpirit: '孙掌柜 · 阳气虚耗（薄如纸片）',
    npcRoleEldritch: '孙掌柜 · 纸肉倒错体',
    npcPortraitKey: 'portrait_sun_paper',
    codexId: 'char_sun_paper',
    lines: [
      {
        speaker: 'right',
        speakerName: '孙掌柜',
        normalText: '姑娘来灵佛镇散心？进了门就别急着走，扎个纸人替你挡灾祈福，去拜拜古佛，什么烦心事都没啦。',
        spiritText: '（灵视下孙掌柜的身形竟薄得像一张剪纸，没有厚度；反倒是他身后那尊笑脸纸人，有着活人般的呼吸与深度！）',
        eldritchText: '“嘻嘻……人变成纸，纸替人活，哪还有什么失业的愁苦？留在极乐里，多轻省啊……”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '墙上怎么贴了这么多名字，还写着“往生极乐”？这些都是以前来许愿的人吗……',
        spiritText: '他不是活人……纸人和掌柜的虚实完全倒错了！案台上的朱砂印和红线肯定藏着当年锁住学校铁门的钥匙。',
        eldritchText: '把活人的喜怒哀乐剥成一张空纸，那绝不是什么极乐！',
      },
    ],
  },

  npc_zhao_noodle: {
    id: 'npc_zhao_noodle',
    npcId: 'zhao_noodle',
    npcName: '赵师傅',
    npcRole: '茶面摊老板 · 表界常态',
    npcRoleSpirit: '赵师傅 · 阳气虚耗（眼窝深陷）',
    npcRoleEldritch: '赵师傅 · 肉身鼎釜融合体',
    npcPortraitKey: 'portrait_zhao_noodle',
    codexId: 'char_zhao_noodle',
    lines: [
      {
        speaker: 'right',
        speakerName: '赵师傅',
        normalText: '来碗热面吧姑娘，吃了我这碗长街阳春面，就再也不用愁生计、再也不用为明天奔波了。',
        spiritText: '（面色惨白青灰，黑眼圈浓重得像墨涂，眼神空洞却仍机械地搅着空无一物的冷锅。）“不愁了……早就不愁了……”',
        eldritchText: '（铁釜与皮肉在黑灰中诡异黏连，咕嘟冒出执念白雾）“多吃一碗吧……佛爷说，无欲无求便是极乐……”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '谢谢赵师傅……对了，我想去古寺看看，怎么听说山门和后院都进不去？',
        spiritText: '他的眼神里全是被掏空的麻木——灵佛镇所谓的“无苦无欲”，就是把人耗成这样吗？',
        eldritchText: '连活着的念头都熬化在锅里了……我必须尽快破除血封，进大雄宝殿查清真相。',
      },
      {
        speaker: 'right',
        speakerName: '赵师傅',
        normalText: '古寺大门紧闭着呢，老和尚当年设了三道血封不让外人进。你先去隔壁百草堂找孙大夫，或问问巷子里的更夫老耿吧。',
        spiritText: '去百草堂旧账本看看……民国那会儿，全镇的人都是从许愿开始疯的。',
        eldritchText: '去学校后面吧……和尚把最怕佛爷看到的东西，全藏进了铁门后的神秘房子里……',
      },
    ],
  },

  npc_monk_zhijing: {
    id: 'npc_monk_zhijing',
    npcId: 'monk_zhijing',
    npcName: '智净法师',
    npcRole: '古寺老僧 · 孤寂守门人',
    npcRoleSpirit: '智净法师 · 清醒的受困者',
    npcRoleEldritch: '智净法师 · 骨塔浮屠肉佛相',
    npcPortraitKey: 'portrait_monk_zhijing',
    codexId: 'char_monk_zhijing',
    lines: [
      {
        speaker: 'right',
        speakerName: '智净法师',
        normalText: '阿弥陀佛……女施主既是误入灵佛镇，切莫轻信“有求必应”之说，更莫对着殿中佛像许下执念。',
        spiritText: '（老僧半身已受阴雾侵蚀，面容枯槁青白，唯有一双眼睛仍保留着令人心酸的清明。）“贫僧早已沦为这极乐梦中一员，却始终无法纠正它……”',
        eldritchText: '（袈裟下隐现骨塔佛龛异象，声音却依旧悲悯嘶哑）“当年是我孤寂半生，将它当成朋友，日日教它诵经、让它假扮佛像……是我害了整座灵佛镇。”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '法师，您在学校后方的神秘房子里留下的手记和佛经，我都看到了……它并不是天生邪恶的怪物，对吗？',
        spiritText: '全镇村民把贪婪和私欲喂给它，它才把“普渡众生”歪解成了把人永远关进无苦的梦里……',
        eldritchText: '法师放心，我不是凭仇恨去毁灭它。我会带着您的经义和这盏灯，进去破开这场极乐牢笼，也替您了却旧债。',
      },
      {
        speaker: 'right',
        speakerName: '智净法师',
        normalText: '若施主执意破梦，先以【残香】点燃内院青铜香炉，借黑猫灵视循青烟入月洞门，再以【朱砂黄符】解开后院古井血封。',
        spiritText: '切记：心净则国土净，愿力若成执，极乐亦成牢。大殿之门开时，请唤醒它……也救救镇民与你自己。',
        eldritchText: '阿弥陀佛……愿施主手中明灯，照破这数十年的迷梦。',
      },
    ],
  },

  npc_geng_watchman: {
    id: 'npc_geng_watchman',
    npcId: 'geng_watchman',
    npcName: '老耿',
    npcRole: '巡夜更夫 · 街巷守夜人',
    npcRoleSpirit: '老耿 · 阳气虚耗（抱锣发抖）',
    npcRoleEldritch: '老耿 · 鸣锣铜钟怪',
    npcPortraitKey: 'portrait_geng_watchman',
    codexId: 'char_geng_watchman',
    lines: [
      {
        speaker: 'right',
        speakerName: '老耿',
        normalText: '哐——！姑娘，天黑了别乱许愿！这灵佛镇看着像网红景区，可一旦动了贪念许愿，就再也走不出去了。',
        spiritText: '（老耿浑身发抖，眼眶青黑凹陷）“民国那场大雾之后，镇子早就没了……只剩敲不完的五更锣。”',
        eldritchText: '（铜锣与胸腔裂口共振，嗡嗡作响）“一更许贪，二更生执，三更入梦不复归……”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '老耿师傅，您知道古寺大门为什么锁着，或者哪儿能找到离开灵佛镇的线索吗？',
        spiritText: '看来整座镇子都在重复民国毁灭前的循环……小巷墙面和百草堂药铺里好像藏着《民国许愿残页》。',
      },
      {
        speaker: 'right',
        speakerName: '老耿',
        normalText: '古寺外有三道血封拦着。你先去百草堂药铺查旧账，再去小巷南边的林家老宅与纸扎铺，孙掌柜那儿藏着学校铁门的钥匙。',
        spiritText: '别忘了常按 [Q] 借你的黑猫看清暗处——没有灵视，肉眼只会看到它想让你看的“热闹古镇”。',
      },
    ],
  },

  npc_school_teacher: {
    id: 'npc_school_teacher',
    npcId: 'school_teacher',
    npcName: '沈先生 / 同窗小梁',
    npcRole: '灵佛学堂师生 · 民国残影',
    npcRoleSpirit: '学堂师生 · 阳气虚耗（诵经残响）',
    npcRoleEldritch: '学堂师生 · 血肉连理几何体',
    npcPortraitKey: 'portrait_school_teacher',
    codexId: 'char_school_teacher',
    lines: [
      {
        speaker: 'right',
        speakerName: '沈先生 / 同窗小梁',
        normalText: '“今日课业暂歇……镇上大人们都涌去古寺求发财了，只剩智净法师匆匆跑进走廊尽头的铁门后藏东西。”',
        spiritText: '（黑板上的粉笔字在灵视下扭曲成血红经文，师生脸色苍白如纸）“我们明明只想安稳读书，为什么大雾一来，连铃声都停在民国了……”',
        eldritchText: '（书桌与师生剪影在诡异几何纹路中交叠回响）“铁门后面……和尚写下了所有真相……求你把它带去古寺……”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '智净法师把真相藏进了走廊尽头的【神秘房子】？我这就用纸扎铺找到的【生锈铁钥匙】打开铁门。',
        spiritText: '连学堂里的孩子也被卷进了这场“极乐之梦”……我会找到和尚留下的全部线索。',
      },
    ],
  },

  npc_dr_sun: {
    id: 'npc_dr_sun',
    npcId: 'dr_sun',
    npcName: '孙大夫',
    npcRole: '百草堂坐堂医 · 表界常态',
    npcRoleSpirit: '孙大夫 · 阳气虚耗（药味腐朽）',
    npcRoleEldritch: '孙大夫 · 药柜百眼枯影',
    npcPortraitKey: 'portrait_dr_sun',
    codexId: 'char_dr_sun',
    lines: [
      {
        speaker: 'right',
        speakerName: '孙大夫',
        normalText: '姑娘脸色不太好，莫不是被古镇的阴风吹着了？这儿的药柜锁着民国老方子，也夹着当年镇民的病案。',
        spiritText: '（药柜散发着陈年霉苦，孙大夫眼底乌青）“那年全镇人都得了怪病——不痛不痒、不喜不悲，嘴里只念叨着‘佛爷赐我极乐’……”',
        eldritchText: '“医得身病，医不得贪执。药柜三字铜锁按民国年份【贰 · 叁 · 柒】一拨便开，你去看看那张许愿残页吧。”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '谢谢孙大夫！我立刻查查看百草堂的药柜与账本。',
        spiritText: '【贰 · 叁 · 柒】……民国二十三年七月，正是灵佛镇彻底消失的节点！',
      },
    ],
  },

  npc_jiang_boatman: {
    id: 'npc_jiang_boatman',
    npcId: 'boatman_jiang',
    npcName: '船夫老蒋',
    npcRole: '水巷渡夫 · 表界常态',
    npcRoleSpirit: '船夫老蒋 · 阳气虚耗（雾中摇橹）',
    npcRoleEldritch: '船夫老蒋 · 雾舟渡魂影',
    npcPortraitKey: 'portrait_boatman_jiang',
    codexId: 'char_boatman_jiang',
    lines: [
      {
        speaker: 'right',
        speakerName: '船夫老蒋',
        normalText: '客官要坐船出镇？唉，水路早就被浓雾堵死了，摇出去三里地，船头又会自己转回灵佛镇码头。',
        spiritText: '（黑眼圈深重，撑篙的手青灰颤抖）“民国那夜以后，没有一艘船离开过这片河道。只有破了古寺那三道血封，大雾才会散。”',
        eldritchText: '“黑灰落进河里喽……古寺的大佛醒了，它在水里呼唤每一个失意的人呢。”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '原来水路和陆路一样都被梦境困死了……只能破除血封、直面古寺里的真相。',
        spiritText: '谢谢老蒋师傅提醒，我会记住的。',
      },
    ],
  },

  npc_gu_elder: {
    id: 'npc_gu_elder',
    npcId: 'gu_elder',
    npcName: '顾老爹 · 灵佛镇民',
    npcRole: '灵佛镇街坊 · 表界常态',
    npcRoleSpirit: '灵佛镇民 · 极乐众生（苍白虚耗）',
    npcRoleEldritch: '灵佛镇民 · 执念异化态',
    npcPortraitKey: 'portrait_gu_elder',
    codexId: 'char_gu_elder',
    lines: [
      {
        speaker: 'right',
        speakerName: '顾老爹 · 灵佛镇民',
        normalText: '外地来的小姑娘啊？听说网上都在夸咱们灵佛镇的古佛灵验！去拜拜吧，求个好前程，求个无忧无虑。',
        spiritText: '（街坊们脸色惨白、重度黑眼圈，僵硬地扬起嘴角）“别走了……外头那么苦、还会失业受委屈，留在这儿多好，什么烦恼都没有……”',
        eldritchText: '（在血封松动的黑灰中，人影化作扭曲的执念触须低语）“佛爷在度化我们……你也一起进极乐世界吧……”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '谢谢老爹，可我不想靠逃避现实来换取虚假的安稳。',
        spiritText: '原来这才是怪物眼中的“极乐众生”——把痛苦和希望一并抽干的空壳。',
      },
    ],
  },

  npc_student_liang: {
    id: 'npc_student_liang',
    npcId: 'student_liang',
    npcName: '同窗小梁',
    npcRole: '灵佛学堂学童 · 抱书赶路',
    npcRoleSpirit: '同窗小梁 · 阳气虚耗（民国旧影）',
    npcRoleEldritch: '同窗小梁 · 课本血字残响',
    npcPortraitKey: 'portrait_student_liang',
    codexId: 'char_student_liang',
    lines: [
      {
        speaker: 'right',
        speakerName: '同窗小梁',
        normalText: '姐姐，沈先生刚宣布放半天假！可我跑出校门才发现，街上的钟表一直停在三点半……',
        spiritText: '（书包里掉出泛黄的民国廿三年练习簿，小梁脸色苍白）“同学名册上我的名字怎么被红笔划掉了……铁门后面到底藏了什么？”',
        eldritchText: '“别翻开那本名册！智净法师把真的佛经锁进校后的神秘房子了，快拿铁钥匙去吧！”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '别慌小梁，我会去学堂和后面那间房子查清楚，一定带大家走出这场大雾。',
        spiritText: '连放学的钟声都凝固在民国廿三年了……我得尽快去纸扎铺找到那把铁钥匙。',
      },
    ],
  },

  npc_baozi_wang: {
    id: 'npc_baozi_wang',
    npcId: 'baozi_wang',
    npcName: '王大娘',
    npcRole: '蒸笼包子铺老板 · 烟火暖灯',
    npcRoleSpirit: '王大娘 · 阳气虚耗（空笼白雾）',
    npcRoleEldritch: '王大娘 · 雾笼执念影',
    npcPortraitKey: 'portrait_baozi_wang',
    codexId: 'char_baozi_wang',
    lines: [
      {
        speaker: 'right',
        speakerName: '王大娘',
        normalText: '闺女刚进镇吧？快趁热来两个鲜肉灌汤大包、再来碗石磨热豆浆！垫饱肚子才有力气逛咱们江南水乡。',
        spiritText: '（灵视下竹蒸笼里翻涌着刺骨冷雾，王大娘笑得眼角僵硬）“从前乱世闹饥荒，我求佛爷让大伙儿永不挨饿……如今笼子倒是一直冒气，可谁也吃不饱啦。”',
        eldritchText: '“别走呀闺女，外头找活儿多难受？留在我铺子前吃包子吧，永远热乎着……”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '大娘手艺真香，谢谢您照应。我先挑点热吃食垫垫肚子，再去街上转转。',
        spiritText: '乱世求温饱本是最朴素的心愿……却被扭曲成了永远散不尽的空蒸笼。',
      },
    ],
  },

  npc_fortune_yuan: {
    id: 'npc_fortune_yuan',
    npcId: 'fortune_yuan',
    npcName: '袁半仙',
    npcRole: '铁口测字摊老板 · 墨镜签筒',
    npcRoleSpirit: '袁半仙 · 阳气虚耗（枯骨竹签）',
    npcRoleEldritch: '袁半仙 · 卦象破执者',
    npcPortraitKey: 'portrait_fortune_yuan',
    codexId: 'char_fortune_yuan',
    lines: [
      {
        speaker: 'right',
        speakerName: '袁半仙',
        normalText: '姑娘且留步！看你眉宇间笼着一层黑雾，偏偏掌心藏着一点不熄的暖灯火——摇一筒灵签还是测个字？',
        spiritText: '（墨镜后渗出幽青微光，竹签哗啦作响）“满镇尽是‘滞’字卦，唯独姑娘你占出个‘破’字。百草堂暗锁记着民国年份，纸扎铺里人纸倒错，切莫看走了眼。”',
        eldritchText: '“三封将破，大雄宝殿里的假佛已经睁眼了……带上一枚桃木八卦符，莫被它的慈悲幻象迷住心神！”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '先生果然眼毒，您摊上的卦签和护身法物，我正好挑几样防身。',
        spiritText: '连街头测字先生都看出了灵佛镇的死局——“破”字卦，就是冲着这场极乐迷梦来的。',
      },
    ],
  },

  npc_newsboy_aming: {
    id: 'npc_newsboy_aming',
    npcId: 'newsboy_aming',
    npcName: '报童阿明',
    npcRole: '灵佛早报摊老板 · 街头号外',
    npcRoleSpirit: '报童阿明 · 阳气虚耗（泛黄旧报）',
    npcRoleEldritch: '报童阿明 · 民国廿三年报童影',
    npcPortraitKey: 'portrait_newsboy_aming',
    codexId: 'char_newsboy_aming',
    lines: [
      {
        speaker: 'right',
        speakerName: '报童阿明',
        normalText: '卖报卖报！《灵佛晚报》最新号外！一文铜钱就能看遍江南奇闻、古寺香火榜，还有昨夜渡口寻人启事！',
        spiritText: '（阿明怀里厚厚一叠报纸的日期全都印着“民国二十三年七月”）“大姐姐，为什么我每天喊的都是同一天的号外？那些买了报去拜佛的客人，第二天名字怎么全上了南岸墓碑……”',
        eldritchText: '“快买一份旧报残张吧！上面印着古寺还没封山前，智净法师最后接受采访说的话！”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '阿明真精神！给我看看你摊上都有哪些报纸和民国旧号外吧。',
        spiritText: '民国廿三年七月的旧报竟还墨迹未干——报纸里肯定藏着解开镇史的关键报道！',
      },
    ],
  },

  npc_flower_lian: {
    id: 'npc_flower_lian',
    npcId: 'flower_lian',
    npcName: '卖花姑娘 · 阿莲',
    npcRole: '水岸花摊老板 · 江南玉兰青莲',
    npcRoleSpirit: '阿莲 · 阳气虚耗（水中白花）',
    npcRoleEldritch: '阿莲 · 渡岸净莲影',
    npcPortraitKey: 'portrait_flower_lian',
    codexId: 'char_flower_lian',
    lines: [
      {
        speaker: 'right',
        speakerName: '卖花姑娘 · 阿莲',
        normalText: '姐姐，刚从江南水岸采的白玉兰和并蒂青莲，还有晒干的桂花香囊与端午艾草束，挑一枝别在襟前可好？',
        spiritText: '（竹篮里的白玉兰在阴雾中却依然洁净透亮）“河对岸的乱葬岗阴气太重，过三座石拱桥前，带束艾草或一枝青莲，能护着心神不被遗照迷住。”',
        eldritchText: '“黑灰落满运河了，唯独这几朵并蒂莲还开着。姐姐，带着这点清香去大雄宝殿吧。”',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '好清雅的花香，在这条湿冷的水巷里难得见到这么鲜活的颜色。我挑几束带上！',
        spiritText: '过桥去乱葬岗前，带上阿莲的青莲与艾草，心里确实安稳许多。',
      },
    ],
  },
};

export type MinigameType =
  | 'dial_apothecary'
  | 'tablets_lin'
  | 'ritual_paper_shop'
  | 'well_backyard'
  | 'buddha_break_obsession';

export interface RoomHotspotDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  spiritOnly?: boolean;
  normalInspect: string;
  spiritInspect: string;
  requiredItem?: string;
  wrongItemHint?: string;
  triggersMinigame?: MinigameType;
  triggersDialogueId?: string;
  grantsItems?: string[];
  solvedFlag?: string;
  solvedText?: string;
  triggersFinale?: boolean;
  unlocksIronGate?: boolean;
  breaksBloodSeal?: 1 | 2 | 3;
  lightsInnerIncense?: boolean;
  opensRoomId?: string;
}

export interface PaperBrideRoomDef {
  id: string;
  act: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  bgAssetKey: keyof AssetRegistry;
  pixelAssetUrl: string;
  codexId: string;
  buildingEntityIds: string[];
  requiresIronGate?: boolean;
  requiresMoonGate?: boolean;
  requiresBuddhaDoor?: boolean;
  ambienceNote: string;
  spiritAmbienceNote: string;
  hotspots: RoomHotspotDef[];
}

export const PAPER_BRIDE_ROOMS: Record<string, PaperBrideRoomDef> = {
  gate_arch: {
    id: 'gate_arch',
    act: 1,
    title: '灵佛镇牌坊 · 归路封雾',
    subtitle: '第一幕 · 网红打卡牌与民国碑文',
    bgAssetKey: 'room_gate_arch',
    pixelAssetUrl: './assets/map_gate.jpg',
    codexId: 'scene_gate_arch',
    buildingEntityIds: ['street_to_gate', 'gate_plaque'],
    ambienceNote: '牌坊下挂着崭新的“网红古镇 · 灵佛有求必应”打卡牌，身后归路却已被死寂浓雾封死。',
    spiritAmbienceNote: '灵视下打卡牌腐朽剥落，民国旧石碑赫然刻着「民国贰叁年柒月 · 灵佛镇绝」。',
    hotspots: [
      {
        id: 'gate_stele',
        label: '镇口打卡牌 / 民国旧碑',
        x: 24,
        y: 34,
        w: 28,
        h: 36,
        normalInspect: '鲜红的旅游打卡牌写着“灵佛古镇 · 许愿必灵”，可底下木框早已朽烂生虫。试着按 [Q] 借黑猫开启灵视细看！',
        spiritInspect: '【灵视真相】青苔下刻着民国旧字：「民国贰叁年柒月（贰 · 叁 · 柒），全镇贪愿成魔，此地已成空城」。',
        solvedFlag: 'seen_gate_date',
      },
      {
        id: 'gate_mist',
        label: '浓雾封锁的归路',
        x: 62,
        y: 38,
        w: 26,
        h: 34,
        normalInspect: '手机信号格彻底归零，往回走十步就会鬼打墙般重新回到牌坊前。',
        spiritInspect: '【灵视】浓雾并非自然天象，而是源自东边灵佛古寺的庞大执念结界——不破三道血封，无人能离镇。',
      },
    ],
  },

  apothecary_tea: {
    id: 'apothecary_tea',
    act: 1,
    title: '百草堂药铺 · 孙大夫旧药柜',
    subtitle: '第一幕 · 坐堂医馆与三字铜锁账匣',
    bgAssetKey: 'room_apothecary_tea',
    pixelAssetUrl: '/assets/mingdeng/shop_apothecary_closeup.jpg',
    codexId: 'scene_apothecary_tea',
    buildingEntityIds: ['street_apothecary'],
    ambienceNote: '药堂内飘着苦涩陈药与潮湿草木气，孙大夫端坐柜台后，目光静静望着旧药柜。',
    spiritAmbienceNote: '灵视下满堂药香变成潮腐香灰味，暗格铜锁上浮现三枚民国汉字转轮。',
    hotspots: [
      {
        id: 'apoth_dr_sun',
        label: '与孙大夫交谈',
        x: 16,
        y: 26,
        w: 28,
        h: 44,
        normalInspect: '百草堂坐堂孙大夫。',
        spiritInspect: '孙大夫在灵视下眼窝深陷，欲言又止。',
        triggersDialogueId: 'npc_dr_sun',
      },
      {
        id: 'apoth_cabinet_lock',
        label: '百草堂旧药柜（三字铜锁）',
        x: 58,
        y: 30,
        w: 28,
        h: 40,
        normalInspect: '一只挂着三字汉字转轮锁的民国老账匣。线索在牌坊石碑或孙大夫口中（贰 · 叁 · 柒）。',
        spiritInspect: '【灵视】药柜暗匣渗出微弱墨光，拨对民国毁灭年份【贰 · 叁 · 柒】即可取出《民国许愿残页》！',
        triggersMinigame: 'dial_apothecary',
        solvedFlag: 'solved_apothecary_dial',
        solvedText: '百草堂药柜暗匣已开，你已取得【《民国许愿残页》】，线索指向林家老宅与纸扎铺。',
      },
    ],
  },

  noodle_stall: {
    id: 'noodle_stall',
    act: 1,
    title: '深夜茶面摊 · 赵师傅暖灯摊位',
    subtitle: '第一幕 · 滚汤铜釜与面档老板赵师傅',
    bgAssetKey: 'room_noodle_stall',
    pixelAssetUrl: '/assets/mingdeng/noodle_stall_boss.jpg',
    codexId: 'scene_noodle_stall',
    buildingEntityIds: ['noodle'],
    ambienceNote: '红灯笼照着翻滚的白雾面锅，赵师傅手执铜勺站在木摊后，低声招呼夜行旅人吃碗热面。',
    spiritAmbienceNote: '【灵视】热气腾腾的铜锅里其实空无一物，只有一缕缕掺着香灰的白雾顺着赵师傅的袖口翻涌。',
    hotspots: [
      {
        id: 'noodle_boss_zhao',
        label: '与面档老板赵师傅交谈',
        x: 42,
        y: 18,
        w: 26,
        h: 46,
        normalInspect: '系着青布围裙的茶面摊老板赵师傅，正盯着锅里的沸汤。',
        spiritInspect: '【灵视】赵师傅眼窝乌青深陷，嘴里反复念叨“吃了这碗面就再也不用愁生计了”。',
        triggersDialogueId: 'npc_zhao_noodle',
      },
      {
        id: 'noodle_cauldron',
        label: '滚沸铜汤锅与青花面碗',
        x: 16,
        y: 54,
        w: 30,
        h: 30,
        normalInspect: '青花瓷碗热气袅袅，汤面上飘着葱花，却闻不到一丝真正的面香。',
        spiritInspect: '【灵视】汤水倒映着民国年间的断壁残垣——原来整条长街的烟火，不过是假佛编织的极乐幻梦。',
      },
      {
        id: 'noodle_ledger',
        label: '摊角泛黄赊账本',
        x: 68,
        y: 56,
        w: 22,
        h: 26,
        normalInspect: '旧账本最后一页停在“民国廿三年秋”，此后数十年再无新账，只有镇民反复记下的许愿签。',
        spiritInspect: '【灵视】账页夹缝写着一行小字：“莫信假佛长生梦，往南过桥去乱葬岗，碑上早已写尽归处。”',
      },
    ],
  },

  vending_alley: {
    id: 'vending_alley',
    act: 1,
    title: '阴暗小巷 & 诡异贩卖机',
    subtitle: '第一幕 · 巡夜更夫老耿与巷墙血字',
    bgAssetKey: 'room_vending_alley',
    pixelAssetUrl: './assets/map_back_alley.jpg',
    codexId: 'scene_vending_alley',
    buildingEntityIds: ['vending', 'street_to_back_alley', 'back_alley_poster', 'alley_spirit_seal'],
    ambienceNote: '阴暗小巷里摆着一台格格不入的旧贩卖机，青蓝灯光映得青砖湿冷反光。',
    spiritAmbienceNote: '灵视下巷墙浮现历代失意旅人留下的求救刻痕与民国许愿告示。',
    hotspots: [
      {
        id: 'alley_geng_npc',
        label: '与巡夜更夫老耿交谈',
        x: 16,
        y: 28,
        w: 26,
        h: 42,
        normalInspect: '提着破旧铜锣的巡夜更夫老耿。',
        spiritInspect: '老耿抱着铜锣瑟瑟发抖。',
        triggersDialogueId: 'npc_geng_watchman',
      },
      {
        id: 'alley_wall_wish',
        label: '巷墙民国残痕与贩卖机',
        x: 54,
        y: 30,
        w: 32,
        h: 40,
        normalInspect: '湿冷墙面上贴着泛黄的旧告示：“古佛极灵，有求必应”。开启灵视 [Q] 似乎能看到底下的血字。',
        spiritInspect: '【灵视真相】告示下刻着一行急促小字：“莫向假佛许愿！家门口旁的林家老宅与纸扎铺藏着牌位与铁门钥匙，去学校找和尚留下的房子！”',
        grantsItems: ['wish_page'],
        solvedFlag: 'found_alley_wish_page',
      },
    ],
  },

  lin_residence: {
    id: 'lin_residence',
    act: 2,
    title: '林家老宅 · 林氏祠堂供桌',
    subtitle: '第二幕 · 五尊牌位与裂纹牌位机关',
    bgAssetKey: 'room_lin_residence',
    pixelAssetUrl: '/assets/mingdeng/lin_ancestral_manor.jpg',
    codexId: 'scene_lin_residence',
    buildingEntityIds: ['home_front_to_home', 'lin_ancestral_altar_spot'],
    ambienceNote: '林氏祠堂朱柱肃穆、红烛摇曳，供桌上五尊黑漆牌位错位摆放，长桌中央留着一道木榫暗槽。',
    spiritAmbienceNote: '灵视下供桌铜镜映出旧日家训：「左偏外姓，次席长房，正中太公，右侍次房，末列无名」。',
    hotspots: [
      {
        id: 'lin_mirror_clue',
        label: '祠堂古铜镜（灵视家训）',
        x: 56,
        y: 22,
        w: 18,
        h: 30,
        normalInspect: '蒙尘的青铜镜映出摇曳红烛，镜背隐约刻着林家排位家训。开启灵视 [Q] 可看清全文。',
        spiritInspect: '【灵视镜铭】「从左至右排位：外姓 → 长房 → 太公 → 次房 → 无名」。按此归正五尊牌位，暗格即开！',
      },
      {
        id: 'lin_tablets_puzzle',
        label: '祠堂五尊牌位（排位机关）',
        x: 74,
        y: 26,
        w: 22,
        h: 36,
        normalInspect: '五尊木牌位底座刻有不同榫口，似乎需要按林家家训从左到右正确排齐。',
        spiritInspect: '【灵视】排齐五尊牌位后，供桌暗格会弹出第二幕关键证物【裂纹牌位】！',
        triggersMinigame: 'tablets_lin',
        solvedFlag: 'solved_lin_tablets',
        solvedText: '五尊牌位已归正，你已从供桌暗格取得关键任务道具【裂纹牌位】。',
      },
    ],
  },

  lin_inner_room: {
    id: 'lin_inner_room',
    act: 2,
    title: '林家老宅 · 内宅厢房',
    subtitle: '第二幕 · 暖灯书案、旧家书与雕花卧榻',
    bgAssetKey: 'room_lin_inner_room',
    pixelAssetUrl: '/assets/mingdeng/lin_ancestral_manor.jpg',
    codexId: 'scene_lin_residence',
    buildingEntityIds: ['home_inner_room', 'home_bed'],
    ambienceNote: '穿过外宅前院步入内宅厢房，暖黄油灯映着雕花架子床与书案，空气里残留着淡淡樟木香。',
    spiritAmbienceNote: '【灵视】书案泛黄家书上渗出焦痕，字里行间记录着林氏先人离开灵佛镇那夜的仓皇叮嘱。',
    hotspots: [
      {
        id: 'lin_room_letter',
        label: '书案泛黄家书',
        x: 12,
        y: 24,
        w: 22,
        h: 30,
        normalInspect: '信笺写着：“镇东古寺香火日盛，邻里却愈发木然，祠堂五尊牌位须按祖训归正方能保家宅清明。”',
        spiritInspect: '【灵视】信尾暗笔补注：“外姓居左，次席长房，正中太公，右侍次房，末列无名——莫让假佛抹去我族名姓！”',
      },
      {
        id: 'lin_room_bed',
        label: '雕花卧榻与油灯',
        x: 34,
        y: 22,
        w: 20,
        h: 32,
        normalInspect: '整洁的民国老式架子床，油灯暖意驱散了从运河带回的湿寒，黑猫在床沿安稳打盹。',
        spiritInspect: '【灵视】此处阳气沉稳，紧邻的东侧【林氏祠堂】正传来牌位暗格共鸣，快去祠堂查探吧。',
      },
    ],
  },

  graveyard_tomb: {
    id: 'graveyard_tomb',
    act: 2,
    title: '荒山乱葬岗 · 民国残碑遗照',
    subtitle: '南岸碑林 · 被雾与雨水浸糊的旧瓷像',
    bgAssetKey: 'room_graveyard_tomb',
    pixelAssetUrl: '/assets/mingdeng/gravestone_blurred_photo.jpg',
    codexId: 'scene_graveyard_tomb',
    buildingEntityIds: ['grave_stone_1', 'grave_stone_2', 'grave_stone_3', 'grave_shrine'],
    ambienceNote: '越过运河石桥步入荒山乱葬岗，无数青苔石碑隐在枯枝冷雾里，眼前墓碑上的椭圆形黑白遗照模糊得辨不清五官。',
    spiritAmbienceNote: '【灵视】遗照上的水渍宛如泪痕缓缓晕开，被抹去面容的旧照下浮现出民国年间镇民最后的姓名与警示。',
    hotspots: [
      {
        id: 'grave_blurred_portrait',
        label: '墓碑模糊遗照（凑近端详）',
        x: 41,
        y: 24,
        w: 18,
        h: 28,
        normalInspect: '嵌在青石碑上的民国椭圆形瓷相早已褪色发黄，五官被雨渍和雾气糊成一团灰影，怎么擦也擦不清晰。',
        spiritInspect: '【灵视真相】雾影在模糊相框里微微晃动——所有在“极乐之梦”中交出执念与痛苦的镇民，连自己的面孔都被假佛一点点擦去了！',
      },
      {
        id: 'grave_moss_inscription',
        label: '青苔碑铭与民国年号',
        x: 24,
        y: 54,
        w: 26,
        h: 26,
        normalInspect: '石碑斑驳刻着“民国廿三年秋 · 灵佛镇合葬之墓”，落款人名几乎全被风化抹平。',
        spiritInspect: '【灵视】碑侧藏着智净法师刻下的急促佛偈：“凡身既葬荒山，镇中何来活人？欲出迷城，须破古寺三道血封。”',
      },
      {
        id: 'grave_incense_ash',
        label: '碑前残香与纸灰',
        x: 56,
        y: 62,
        w: 24,
        h: 24,
        normalInspect: '三炷半截线香仍在阴风里冒着细烟，仿佛刚有人来祭拜过这些早已被世人遗忘的故人。',
        spiritInspect: '【灵视】青烟一路飘向北岸的【林家老宅】与【灵佛古寺】——执念未散之前，无人能真正安息。',
      },
    ],
  },

  paper_shop: {
    id: 'paper_shop',
    act: 2,
    title: '纸扎铺 · 红灯朱砂工作台',
    subtitle: '第二幕 · 虚实倒错与活体纸人惊魂',
    bgAssetKey: 'room_paper_shop',
    pixelAssetUrl: './assets/map_paper_shop.jpg',
    codexId: 'scene_paper_shop',
    buildingEntityIds: ['street_to_paper_shop', 'home_front_to_paper_shop', 'paper_shop_counter', 'paper_workbench_spot'],
    ambienceNote: '满架笑脸纸人迎风轻晃，墙上贴满“往生极乐”字条，孙掌柜静静站在红灯暗影中。',
    spiritAmbienceNote: '【深度/灵视惊变】孙掌柜薄如纸片，反倒是案台右侧的纸人传出活人心跳！',
    hotspots: [
      {
        id: 'paper_sun_npc',
        label: '与纸扎铺孙掌柜交谈',
        x: 58,
        y: 24,
        w: 26,
        h: 32,
        normalInspect: '纸扎铺老板孙掌柜。',
        spiritInspect: '灵视下他薄得像一张贴在空气里的纸人！',
        triggersDialogueId: 'npc_sun_paper',
      },
      {
        id: 'paper_wish_wall',
        label: '历代许愿名讳墙',
        x: 12,
        y: 24,
        w: 30,
        h: 34,
        normalInspect: '满墙贴着“求暴富”“求转运”“求长生”的红纸条，落款全是民国年间的灵佛镇民。',
        spiritInspect: '【灵视线索】案台朱砂仪轨刻着三步破虚法：「① 落朱砂印 → ② 系定魂红线 → ③ 照见纸人活目」。',
      },
      {
        id: 'paper_workbench_ritual',
        label: '朱砂印、红线与笑脸纸人（破虚机关）',
        x: 44,
        y: 60,
        w: 44,
        h: 30,
        normalInspect: '案台上摆着朱砂印、红线与一尊诡异微笑的纸人。开启灵视 [Q] 看清虚实倒错后再按顺序布阵！',
        spiritInspect: '【灵视】纸人胸口竟藏着铁器反光！依序排列朱砂印与红线，即可逼出【生锈铁钥匙】与【朱砂黄符】！',
        triggersMinigame: 'ritual_paper_shop',
        solvedFlag: 'solved_paper_ritual',
        solvedText: '活体纸人惊魂已平息！你已取得【生锈铁钥匙】（开学校封锁铁门）与【朱砂黄符】。',
      },
    ],
  },

  school_classroom: {
    id: 'school_classroom',
    act: 3,
    title: '灵佛学堂 · 教学楼走廊与废弃教室',
    subtitle: '第三幕 · 扭曲佛经黑板与封锁铁门',
    bgAssetKey: 'room_school_classroom',
    pixelAssetUrl: './assets/map_school_hall.jpg',
    codexId: 'scene_school_classroom',
    buildingEntityIds: ['street_to_school', 'school_yard_to_hall', 'school_blackboard', 'school_flagpole', 'school_classroom_spot'],
    ambienceNote: '废弃校园一片死寂，旧教室里课桌倾倒，走廊尽头一扇沉重的【封锁铁门】紧紧上锁。',
    spiritAmbienceNote: '灵视下黑板渗出扭曲佛经血字：“苦海无边，留身入梦，即为极乐”——正是怪物歪解的经文！',
    hotspots: [
      {
        id: 'school_teacher_npc',
        label: '与学堂师生回响交谈',
        x: 12,
        y: 28,
        w: 24,
        h: 40,
        normalInspect: '窗边仿佛站着沈先生与同窗小梁的残影。',
        spiritInspect: '灵视下师生正低声诉说和尚当年藏秘的去处。',
        triggersDialogueId: 'npc_school_teacher',
      },
      {
        id: 'school_blackboard_clue',
        label: '废弃教室黑板（灵视扭曲佛经）',
        x: 40,
        y: 18,
        w: 30,
        h: 32,
        normalInspect: '黑板上满是斑驳粉笔灰，隐约写着“民国停课告示”。开启灵视 [Q] 看看隐藏字迹。',
        spiritInspect: '【灵视血经】黑板浮现歪曲佛经：“去其苦痛，剥其凡身，永留雾中即极乐！”旁有一行小字批注：“它学歪了！真相在铁门后——智净。”',
        solvedFlag: 'seen_school_sutra',
      },
      {
        id: 'school_iron_gate_lock',
        label: '走廊尽头【封锁铁门】→ 神秘房子',
        x: 72,
        y: 30,
        w: 22,
        h: 46,
        normalInspect: '生锈铁锁死死锁住通往后方【神秘房子】的铁门。需要从纸扎铺取得的【生锈铁钥匙】。',
        spiritInspect: '门后传来和尚留下的微弱经声与第一道血封的躁动——选中【生锈铁钥匙】即可开锁进入【神秘房子】！',
        requiredItem: 'rusty_iron_key',
        wrongItemHint: '铁门被大锁封死，需要从南边【纸扎铺】取得【生锈铁钥匙】并选中后开启。',
        unlocksIronGate: true,
        opensRoomId: 'mystery_house',
        solvedFlag: 'iron_gate_opened',
        solvedText: '咔哒——生锈铁锁应声断开！【封锁铁门】已开启，点击即可步入校园后方的【神秘房子】。',
      },
    ],
  },

  mystery_house: {
    id: 'mystery_house',
    act: 3,
    title: '神秘房子 · 智净法师藏秘旧宅',
    subtitle: '第三幕 · 和尚真相三大线索与【血封 1/3】',
    bgAssetKey: 'room_mystery_house',
    pixelAssetUrl: './assets/map_house.jpg',
    codexId: 'scene_mystery_house',
    buildingEntityIds: ['street_to_mansion', 'school_hall_to_house'],
    requiresIronGate: true,
    ambienceNote: '校园后方被铁门封锁的旧宅，暗格与供桌上尘封着智净法师当年拼死藏下的经卷与日记。',
    spiritAmbienceNote: '灵视下屋内悬浮着第一道猩红【血封】，集齐三大真相线索后即可破除【血封 1/3】！',
    hotspots: [
      {
        id: 'mystery_sutra',
        label: '案头暗格 · 【带批注的残破佛经】',
        x: 12,
        y: 44,
        w: 24,
        h: 28,
        normalInspect: '翻开暗格中的残破佛经，页边写着智净批注：“极乐在心，非是困人于雾，它听岔了……”',
        spiritInspect: '【已收下核心线索 1/3】带批注的残破佛经已入行囊，这是终局破执的关键经义。',
        grantsItems: ['annotated_sutra'],
        solvedFlag: 'found_annotated_sutra',
      },
      {
        id: 'mystery_diary',
        label: '旧箱夹层 · 【和尚悔恨手记】',
        x: 40,
        y: 48,
        w: 24,
        h: 28,
        normalInspect: '染血日记揭露了全部前史：智净法师当年与刚生灵智的怪物结友、教它诵经并让它假扮佛像，却因村民贪欲投喂令它歪解极乐；和尚阻拦反致全镇覆灭，如今仍清醒却纠正不了它。',
        spiritInspect: '【已收下核心线索 2/3】和尚悔恨手记末页写有后院古井血符破封口诀：「渡 → 执 → 醒」！',
        grantsItems: ['monk_diary'],
        solvedFlag: 'found_monk_diary',
      },
      {
        id: 'mystery_incense_guide',
        label: '佛龛暗屉 · 【古寺破封指引与残香】',
        x: 68,
        y: 42,
        w: 24,
        h: 28,
        normalInspect: '暗屉中藏着三支民国旧残香与古寺破封指引：“于内院青铜香炉燃残香，青烟引路开月洞门。”',
        spiritInspect: '【已收下核心线索 3/3】古寺破封指引与残香已入行囊！',
        grantsItems: ['temple_guide_incense'],
        solvedFlag: 'found_temple_guide',
      },
      {
        id: 'mystery_first_blood_seal',
        label: '墙面猩红封印 · 破除【血封 1/3】',
        x: 34,
        y: 16,
        w: 32,
        h: 24,
        normalInspect: '一道脉动着的猩红血封压在旧宅正梁上。集齐屋内三大和尚线索并开启灵视 [Q]，即可破除此封！',
        spiritInspect: '【血封 1/3】集齐佛经、手记与破封残香后点击此处，即可破除第一道血封（全镇飘落黑灰、大雄宝殿演化 Stage 1）！',
        breaksBloodSeal: 1,
        solvedFlag: 'blood_seal_1_broken',
        solvedText: '轰——第一道【血封 1/3】已破！灵佛镇开始飘落黑灰，大雄宝殿演化至 Stage 1（荒芜落灰）。请前往东边【灵佛古寺】！',
      },
    ],
  },

  temple_inner: {
    id: 'temple_inner',
    act: 4,
    title: '灵佛古寺 · 内院青铜香炉',
    subtitle: '第四幕 · 智净法师与残香引魂线',
    bgAssetKey: 'room_temple_inner',
    pixelAssetUrl: './assets/map_inner_courtyard.jpg',
    codexId: 'scene_temple_inner',
    buildingEntityIds: ['street_to_alley', 'street_to_temple_gate', 'incense'],
    ambienceNote: '跨过水巷石桥踏入古寺内院，中庭青铜香炉香灰冰冷，智净法师立于檐下叹息。',
    spiritAmbienceNote: '灵视下内院红墙隐现月洞门暗纹，需点燃【古寺破封指引与残香】方能引魂开路。',
    hotspots: [
      {
        id: 'temple_monk_npc',
        label: '与古寺和尚【智净法师】交谈',
        x: 14,
        y: 26,
        w: 26,
        h: 44,
        normalInspect: '守在古寺山门与内院的智净法师。',
        spiritInspect: '虽受阴雾侵蚀，智净法师依然保持清醒，将最后的希望托付于你。',
        triggersDialogueId: 'npc_monk_zhijing',
      },
      {
        id: 'temple_bronze_censer',
        label: '内院青铜香炉（点燃【残香】）',
        x: 44,
        y: 42,
        w: 24,
        h: 34,
        normalInspect: '冰冷的青铜香炉。选中神秘房子找到的【古寺破封指引与残香】即可点燃引魂青烟。',
        spiritInspect: '【灵视】燃起残香后，青烟化作引魂线直射东侧月洞门暗纹，开启通往【古寺后院】的通路！',
        requiredItem: 'temple_guide_incense',
        wrongItemHint: '请先在校园后方的【神秘房子】集齐【古寺破封指引与残香】并选中，再点燃青铜香炉。',
        lightsInnerIncense: true,
        solvedFlag: 'inner_incense_lit',
        solvedText: '残香燃起！灵视下青烟化作细长引魂线指向东侧月洞门，通往【古寺后院】的通路已开启！',
      },
      {
        id: 'temple_moon_gate_portal',
        label: '月洞门 → 进入【古寺后院】',
        x: 74,
        y: 28,
        w: 20,
        h: 44,
        normalInspect: '通往古寺后院荒祠与古井的月洞门。需先于青铜香炉点燃【残香】显现引魂线。',
        spiritInspect: '青烟缭绕月洞门——点击直接进入【古寺后院】解开古井血封 2/3！',
        opensRoomId: 'temple_backyard',
      },
    ],
  },

  temple_backyard: {
    id: 'temple_backyard',
    act: 4,
    title: '灵佛古寺 · 后院荒祠与古井',
    subtitle: '第四幕 · 古井血符与【血封 2/3】',
    bgAssetKey: 'room_temple_backyard',
    pixelAssetUrl: './assets/map_courtyard.jpg',
    codexId: 'scene_temple_backyard',
    buildingEntityIds: ['inner_to_courtyard'],
    requiresMoonGate: true,
    ambienceNote: '荒废的后院冷风呜咽，东南角一口枯石古井贴满暗红血符，井口压着第二道血封。',
    spiritAmbienceNote: '灵视下古井血符翻涌如活物，结合【和尚悔恨手记】口诀与【朱砂黄符】即可破除【血封 2/3】！',
    hotspots: [
      {
        id: 'backyard_boatman_echo',
        label: '水巷渡夫老蒋的遥呼',
        x: 12,
        y: 34,
        w: 22,
        h: 36,
        normalInspect: '后院矮墙外便是雾江水巷，隐约可见船夫老蒋撑着乌篷船徘徊。',
        spiritInspect: '与老蒋对话，了解水路被封的真相。',
        triggersDialogueId: 'npc_jiang_boatman',
      },
      {
        id: 'backyard_shrine_hint',
        label: '荒祠残壁铭文',
        x: 38,
        y: 22,
        w: 24,
        h: 30,
        normalInspect: '荒祠残壁留着智净法师仓促刻下的三字顺序提示。',
        spiritInspect: '【灵视】壁铭与【和尚悔恨手记】相互印证：压井破封三印依次为「渡 → 执 → 醒」！',
      },
      {
        id: 'backyard_well_seal',
        label: '古井血符封印（解开【血封 2/3】）',
        x: 66,
        y: 38,
        w: 26,
        h: 40,
        normalInspect: '枯井口封着重重血符。选中【朱砂黄符】并依【和尚悔恨手记】口诀解封！',
        spiritInspect: '【血封 2/3】选中【朱砂黄符】点击古井，依「渡 → 执 → 醒」镇符破封，彻底打开大雄宝殿正门！',
        requiredItem: 'cinnabar_talisman',
        wrongItemHint: '需先持有并选中【朱砂黄符】（来自第二幕纸扎铺）才能镇压古井血符。',
        triggersMinigame: 'well_backyard',
        solvedFlag: 'blood_seal_2_broken',
        solvedText: '古井血符尽碎，【血封 2/3】已破！大雄宝殿演化 Stage 2（渗血裂肉），正殿大门轰然开启！',
      },
      {
        id: 'backyard_to_buddha',
        label: '前往【大雄宝殿 · 佛像前】→',
        x: 40,
        y: 62,
        w: 22,
        h: 22,
        normalInspect: '破除后院古井【血封 2/3】后，即可直入大雄宝殿直面假佛。',
        spiritInspect: '正殿大门已开，点击步入第五幕【大雄宝殿 · 佛像前】！',
        opensRoomId: 'temple_buddha',
      },
    ],
  },

  temple_buddha: {
    id: 'temple_buddha',
    act: 5,
    title: '大雄宝殿 · 佛像前（极乐破执）',
    subtitle: '第五幕 · 血肉骨塔千手肉佛与【血封 3/3】',
    bgAssetKey: 'room_temple_buddha',
    pixelAssetUrl: './assets/temple_stage_0.jpg',
    codexId: 'scene_temple_buddha',
    buildingEntityIds: ['inner_to_buddha', 'buddha_altar'],
    requiresBuddhaDoor: true,
    ambienceNote: '推开大雄宝殿沉重殿门，金身“灵佛”端坐高台，微笑着呼唤你放下尘世苦恼、留在此地。',
    spiritAmbienceNote: '【Stage 3 · 血肉骨塔与千手肉佛】灵视全开下金身裂开，执念核心剧烈搏动！结合【裂纹牌位】【朱砂黄符】【带批注的残破佛经】破除最后一道血封！',
    hotspots: [
      {
        id: 'buddha_monk_echo',
        label: '智净法师最后的嘱托',
        x: 12,
        y: 34,
        w: 22,
        h: 36,
        normalInspect: '殿柱旁浮现智净法师的微弱身影。',
        spiritInspect: '法师合十低语：“勿怀恨意，以明灯照见它的执念，破执方见真。”',
        triggersDialogueId: 'npc_monk_zhijing',
      },
      {
        id: 'buddha_sutra_altar',
        label: '佛前供台（对照三件证物）',
        x: 68,
        y: 44,
        w: 22,
        h: 32,
        normalInspect: '供台上需要三股破执之力：【裂纹牌位】（还众生本名）、【朱砂黄符】（镇散迷雾）、【带批注的残破佛经】（点破极乐真义）。',
        spiritInspect: '【灵视破绽】直面假佛核心，依「灯（点亮希望）→ 执（照见偏执）→ 归（还众生归途）」即可破除【血封 3/3】并化解执念！',
      },
      {
        id: 'buddha_obsession_core',
        label: '直面灵佛核心 · 破执终局【血封 3/3】',
        x: 37,
        y: 16,
        w: 28,
        h: 48,
        normalInspect: '庄严金佛正温柔地低语：“世间太苦，留下来吧，我渡你入极乐……”请先按 [Q] 开启黑猫【灵视】看穿它的执念破绽！',
        spiritInspect: '【第五幕终局】金身彻底龟裂，千手肉佛与骨塔显形！点击此处展开最终破执，破除【血封 3/3】并化解它的执念！',
        triggersMinigame: 'buddha_break_obsession',
        triggersFinale: true,
        solvedFlag: 'blood_seal_3_broken',
        solvedText: '执念已化，【血封 3/3】尽破！极乐之梦随之崩散，《明灯传》第一盏希望之灯已然点亮。',
      },
    ],
  },
};

export interface CodexCharacterForms {
  normal: { label: string; desc: string };
  drained: { label: string; desc: string };
  eldritch: { label: string; desc: string };
}

export interface CodexEntryDef {
  id: string;
  category: 'scene' | 'character';
  title: string;
  subtitle: string;
  actTag: string;
  assetKey: keyof AssetRegistry;
  /** Scene entries provide both pixel overworld art and Paper Bride painted art */
  pixelAssetUrl?: string;
  lore: string;
  /** Character entries support switching Normal / Drained / Eldritch forms */
  forms?: CodexCharacterForms;
  defaultUnlocked?: boolean;
}

export const CODEX_ENTRIES: CodexEntryDef[] = [
  // ==================== 【场景图鉴】 (10) ====================
  {
    id: 'scene_gate_arch',
    category: 'scene',
    title: '灵佛镇牌坊',
    subtitle: '第一幕 · 归路封雾',
    actTag: '第 1 幕',
    assetKey: 'room_gate_arch',
    pixelAssetUrl: './assets/map_gate.jpg',
    lore: '表面挂着“网红古镇 · 灵佛有求必应”的打卡牌，实则一迈进牌坊便手机失灵、归路为阴雾吞没。灵视下可见民国毁灭旧碑。',
    defaultUnlocked: true,
  },
  {
    id: 'scene_apothecary_tea',
    category: 'scene',
    title: '百草堂药铺 & 深夜茶面摊',
    subtitle: '第一幕 · 长街烟火假象',
    actTag: '第 1 幕',
    assetKey: 'room_apothecary_tea',
    pixelAssetUrl: './assets/map_street_town.jpg',
    lore: '灵佛镇主街最热闹的角落。孙大夫的旧药柜里锁着《民国许愿残页》，赵师傅的茶面摊终日飘着“吃了便再无烦恼”的执念白雾。',
  },
  {
    id: 'scene_vending_alley',
    category: 'scene',
    title: '阴暗小巷 & 诡异贩卖机',
    subtitle: '第一幕 · 巡夜更夫与墙铭',
    actTag: '第 1 幕',
    assetKey: 'room_vending_alley',
    pixelAssetUrl: './assets/map_back_alley.jpg',
    lore: '连接主街与家门口的潮湿窄巷。老旧贩卖机散发不自然的青光，巡夜更夫老耿每夜在此警告旅人莫乱许愿。',
  },
  {
    id: 'scene_noodle_stall',
    category: 'scene',
    title: '深夜茶面摊 · 赵师傅面档',
    subtitle: '第一幕 · 暖灯铜釜与冷锅白雾',
    actTag: '第 1 幕',
    assetKey: 'room_noodle_stall',
    pixelAssetUrl: '/assets/mingdeng/noodle_stall_boss.jpg',
    lore: '灵佛镇大街中段灯火最暖的深夜面档，老板赵师傅守着滚烫铜锅不断劝旅人歇脚，灵视下却只见空锅香灰与无休止的逃避执念。',
  },
  {
    id: 'scene_lin_residence',
    category: 'scene',
    title: '林家老宅 · 外宅内宅与祠堂',
    subtitle: '第二幕 · 牌位与旧姓',
    actTag: '第 2 幕',
    assetKey: 'room_lin_residence',
    pixelAssetUrl: '/assets/mingdeng/lin_ancestral_manor.jpg',
    lore: '前院、内宅厢房与林氏祠堂三进相连的民国老宅。厢房家书与祠堂五尊牌位共同守护着【裂纹牌位】，见证镇民在极乐梦境中逐渐失去名姓的过往。',
  },
  {
    id: 'scene_graveyard_tomb',
    category: 'scene',
    title: '荒山乱葬岗 · 模糊遗照残碑',
    subtitle: '南岸碑林 · 民国合葬旧冢',
    actTag: '第 2 幕',
    assetKey: 'room_graveyard_tomb',
    pixelAssetUrl: '/assets/mingdeng/gravestone_blurred_photo.jpg',
    lore: '沿码头石桥向南走入的荒山碑林。墓碑上嵌着的民国椭圆瓷相被雨雾浸得模糊难辨，正是灵佛镇民国覆灭后最沉默的铁证。',
  },
  {
    id: 'scene_paper_shop',
    category: 'scene',
    title: '纸扎铺 · 朱砂工作台',
    subtitle: '第二幕 · 纸替与贪欲',
    actTag: '第 2 幕',
    assetKey: 'room_paper_shop',
    pixelAssetUrl: './assets/map_paper_shop.jpg',
    lore: '挂满笑脸纸人与“往生极乐”名讳条的铺面。在深度/灵视下显露孙掌柜薄如纸片、纸人却有活人深度的虚实倒错。',
  },
  {
    id: 'scene_school_classroom',
    category: 'scene',
    title: '灵佛学堂 · 废弃走廊',
    subtitle: '第三幕 · 扭曲佛经黑板',
    actTag: '第 3 幕',
    assetKey: 'room_school_classroom',
    pixelAssetUrl: './assets/map_school_hall.jpg',
    lore: '时间停留在民国毁灭前夕的废弃校园，灵视下黑板浮现被怪物曲解的血红佛经，走廊尽头的封锁铁门通往和尚藏秘之所。',
  },
  {
    id: 'scene_mystery_house',
    category: 'scene',
    title: '神秘房子 · 封锁旧宅',
    subtitle: '第三幕 · 和尚真相与血封 1/3',
    actTag: '第 3 幕',
    assetKey: 'room_mystery_house',
    pixelAssetUrl: './assets/map_house.jpg',
    lore: '智净法师拼死隐藏真相的校园深处旧宅，珍藏着【带批注的残破佛经】【和尚悔恨手记】与【古寺破封指引与残香】，也是第一道血封所在。',
  },
  {
    id: 'scene_temple_inner',
    category: 'scene',
    title: '灵佛古寺 · 内院香炉',
    subtitle: '第四幕 · 残香引魂线',
    actTag: '第 4 幕',
    assetKey: 'room_temple_inner',
    pixelAssetUrl: './assets/map_inner_courtyard.jpg',
    lore: '古寺中庭的青铜香炉见证了数十年贪念香火。点燃和尚留下的残香后，灵视下青烟化作引魂线直指月洞门暗纹。',
  },
  {
    id: 'scene_temple_backyard',
    category: 'scene',
    title: '古寺后院 · 荒祠古井',
    subtitle: '第四幕 · 古井血符与血封 2/3',
    actTag: '第 4 幕',
    assetKey: 'room_temple_backyard',
    pixelAssetUrl: './assets/map_courtyard.jpg',
    lore: '智净法师设下第二道血封阻拦怪物的荒废后院。结合悔恨手记与朱砂黄符破除古井封印后，大雄宝殿随之演化 Stage 2 并敞开殿门。',
  },
  {
    id: 'scene_temple_buddha',
    category: 'scene',
    title: '大雄宝殿 · 灵佛像前',
    subtitle: '第五幕 · 极乐破执与希望明灯',
    actTag: '第 5 幕',
    assetKey: 'room_temple_buddha',
    pixelAssetUrl: './assets/temple_stage_0.jpg',
    lore: '整场“极乐之梦”的源头。随着血封 0/3→3/3 逐一破除，殿中假佛由香火金身演化为荒芜落灰、渗血裂肉直至血肉骨塔与千手肉佛，终在明灯照彻下化解执念。',
  },

  // ==================== 【角色图鉴】 (10，含三形态切换) ====================
  {
    id: 'char_protagonist',
    category: 'character',
    title: '林小盏',
    subtitle: '主角 · 失业旅人与提灯者',
    actTag: '主角',
    assetKey: 'portrait_protagonist',
    lore: '刚经历失业、陷入迷茫的年轻人。刷到“灵佛镇古佛极灵”的网传消息后带着黑猫前来散心，最终看穿极乐梦境并非仇恨诛杀，而是以清醒与勇气点亮《明灯传》的第一盏希望之灯。',
    forms: {
      normal: { label: '表界常态', desc: '提着红纸油灯、怀抱黑猫步入灵佛镇的迷茫旅人，神情沉静而倔强。' },
      drained: { label: '阴雾浸染', desc: '在阳火低落、黑灰飘落的里世界中咬牙前行，依然紧握心中不灭的微光。' },
      eldritch: { label: '明灯破执', desc: '看穿“愿力若成执，极乐亦成牢”的佛理真意，以明灯照破数十年迷梦。' },
    },
    defaultUnlocked: true,
  },
  {
    id: 'char_black_cat',
    category: 'character',
    title: '黑猫',
    subtitle: '伙伴 · 灵视媒介',
    actTag: '伙伴',
    assetKey: 'portrait_black_cat',
    lore: '林小盏养的黑猫，平日温顺黏人，却对阴阳执念极其敏感。踏入灵佛镇后率先察觉死寂异样，成为林小盏开启【灵视】、撕破网红假象的关键媒介。',
    forms: {
      normal: { label: '温顺常态', desc: '皮毛如墨、目光清亮的随行黑猫，总安静守在林小盏脚边。' },
      drained: { label: '炸毛示警', desc: '面对执念浓雾弓背竖尾，双瞳亮起幽青灵光，引导主人开启 [Q] 灵视。' },
      eldritch: { label: '通灵护灯', desc: '在大雄宝殿血肉异变中毫不退缩，替主人锁定假佛执念破绽。' },
    },
    defaultUnlocked: true,
  },
  {
    id: 'char_sun_paper',
    category: 'character',
    title: '孙掌柜',
    subtitle: '纸扎铺老板 · 虚实倒错',
    actTag: '第 2 幕',
    assetKey: 'portrait_sun_paper',
    lore: '表面经营家门口旁的纸扎铺，实则在民国年间便已被极乐执念掏空肉身，成为“老板薄如纸片、纸人反具活人深度”的诡异存在。',
    forms: {
      normal: { label: '表世界常态', desc: '笑眯眯招呼客人扎纸祈福的古镇纸扎铺掌柜，动作略显僵硬。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '面色青灰惨白、重度黑眼圈，在深度视野下薄得宛如一张剪纸。' },
      eldritch: { label: '里世界二阶 · 纸肉倒错体', desc: '皮肉化作竹篾彩纸、纸人却发出活人心跳的民俗禁忌畸变态。' },
    },
  },
  {
    id: 'char_zhao_noodle',
    category: 'character',
    title: '赵师傅',
    subtitle: '茶面摊老板 · 无愁冷锅',
    actTag: '第 1 幕',
    assetKey: 'portrait_zhao_noodle',
    lore: '长街深夜茶面摊摊主，口中反复念叨“吃了这碗面就再也不用愁生计了”，映照出凡人被生活压垮后渴望逃避的执念。',
    forms: {
      normal: { label: '表世界常态', desc: '守着暖灯热汤的古镇面摊师傅，热情劝过路旅人歇脚吃面。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '眼窝深陷发青、神情麻木恍惚，机械搅动着空无一物的冷锅。' },
      eldritch: { label: '里世界二阶 · 肉身鼎釜融合体', desc: '躯壳与滚烫铜釜血肉相融，不断蒸腾出诱人放弃尘世苦痛的白雾。' },
    },
  },
  {
    id: 'char_monk_zhijing',
    category: 'character',
    title: '智净法师',
    subtitle: '古寺和尚 · 旧友之债',
    actTag: '第 3–5 幕',
    assetKey: 'portrait_monk_zhijing',
    lore: '民国年间古寺中善良而孤寂的老僧。最早结识初开灵智的怪物、教它佛经并让它假扮佛像；发现贪欲令怪物歪解极乐后拼死阻拦却同归覆灭。即便自己也受困雾中，仍保持清醒，暗中布下血封与线索等待破梦之人。',
    forms: {
      normal: { label: '表世界常态', desc: '立于古寺红墙前的清瘦老僧，神色悲悯而沧桑。' },
      drained: { label: '里世界一阶 · 受困清醒者', desc: '半身已现青灰虚耗之态，眼神却始终清明，深怀自责却无力独自纠正旧友。' },
      eldritch: { label: '里世界二阶 · 骨塔浮屠肉佛相', desc: '身负整座灵佛镇因果与执念反噬，袈裟下隐现骨塔佛龛异象，仍合十护持来者。' },
    },
  },
  {
    id: 'char_geng_watchman',
    category: 'character',
    title: '老耿',
    subtitle: '巡夜更夫 · 街巷警钟',
    actTag: '第 1 幕',
    assetKey: 'portrait_geng_watchman',
    lore: '终夜徘徊于主要大街与阴暗小巷的巡夜更夫，一遍遍敲响铜锣提醒误入者“天黑别乱许愿，进了灵佛镇就走不出去了”。',
    forms: {
      normal: { label: '表世界常态', desc: '提着铜锣与灯笼在青石巷巡夜的老更夫，面容严肃。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '脸色惨白、缩在巷角瑟瑟发抖，手中锣槌抖个不停。' },
      eldritch: { label: '里世界二阶 · 鸣锣铜钟怪', desc: '胸膛与裂口铜钟融为一体，每敲一响便震出滚滚民国执念余波。' },
    },
  },
  {
    id: 'char_school_teacher',
    category: 'character',
    title: '沈先生 / 同窗小梁',
    subtitle: '学堂师生 · 民国残响',
    actTag: '第 3 幕',
    assetKey: 'portrait_school_teacher',
    lore: '滞留在灵佛学堂操场与教学楼走廊的民国师生回响，记得智净法师当年冲进铁门藏匿日记的那一夜。',
    forms: {
      normal: { label: '表世界常态', desc: '身着民国长衫与学生装的淡淡剪影，仿佛仍在等待下课铃响。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '面色死白、眼眶乌青，机械重复着黑板上被扭曲的佛经语句。' },
      eldritch: { label: '里世界二阶 · 血肉连理几何体', desc: '被执念规则折叠进教室桌椅与黑板框线的诡异几何畸变形态。' },
    },
  },
  {
    id: 'char_dr_sun',
    category: 'character',
    title: '孙大夫',
    subtitle: '百草堂坐堂医 · 旧账见证人',
    actTag: '第 1 幕',
    assetKey: 'portrait_dr_sun',
    lore: '守在百草堂药铺的老大夫，目睹民国年间全镇人因贪婪许愿而逐渐失魂麻木，将《民国许愿残页》锁进了旧药柜。',
    forms: {
      normal: { label: '表世界常态', desc: '端坐药柜前的温厚老医，替路人把脉开安神汤。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '满身苦涩霉气，黑眼圈沉重，叹息“医得身病，医不得贪执”。' },
      eldritch: { label: '里世界二阶 · 药柜百眼枯影', desc: '枯瘦身躯与百格药屉重影交错，每格抽屉皆藏着昔日镇民的贪愿。' },
    },
  },
  {
    id: 'char_boatman_jiang',
    category: 'character',
    title: '船夫老蒋',
    subtitle: '水巷渡夫 · 无岸乌篷',
    actTag: '第 4 幕',
    assetKey: 'portrait_boatman_jiang',
    lore: '守在水巷码头的老船夫，明知浓雾封死了所有水路，却依旧日复一日摇着永远驶不出灵佛镇的乌篷船。',
    forms: {
      normal: { label: '表世界常态', desc: '戴着斗笠靠在乌篷船头的古镇老船夫。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '面容青灰、双目无神地机械划桨，水花泛起冷白雾气。' },
      eldritch: { label: '里世界二阶 · 雾舟渡魂影', desc: '船身与雾中残魂纠缠一体，成为灵佛镇“只进不出”的活体界碑。' },
    },
  },
  {
    id: 'char_gu_elder',
    category: 'character',
    title: '顾老爹与极乐镇民',
    subtitle: '大街街坊 · 愿力反噬众生',
    actTag: '第 1–5 幕',
    assetKey: 'portrait_gu_elder',
    lore: '灵佛镇的普通街坊。他们不是天生的恶人，只是乱世与贫苦中动了贪念的凡人；在怪物歪解的“极乐”里，他们失去了痛苦，也失去了活着的光彩。',
    forms: {
      normal: { label: '表世界常态', desc: '在长街往来闲聊的民国风古镇居民，神情略显僵硬呆板。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '面色惨白青灰、重度黑眼圈、眼窝凹陷，在怪物眼中却是“已无烦恼的极乐众生”。' },
      eldritch: { label: '里世界二阶 · 执念畸变众生', desc: '血封破除后显露触手血肉与执念雾丝交织的禁忌形态，呼唤旅人一同留入梦境。' },
    },
  },
  {
    id: 'char_student_liang',
    category: 'character',
    title: '同窗小梁',
    subtitle: '灵佛学堂学童 · 凝固放学钟声',
    actTag: '第 3 幕',
    assetKey: 'portrait_student_liang',
    lore: '背着帆布书包、额系白布条的灵佛学堂学生，一直以为今天只是普通放半天假的日子，却不知道钟表早已停在民国廿三年。',
    forms: {
      normal: { label: '表世界常态', desc: '捧着练习簿在长街奔走的青布校服学童。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '翻遍名册却找不到自己名字，茫然守在学堂门前。' },
      eldritch: { label: '里世界二阶 · 残卷书声', desc: '书页飘散出歪曲经文，却仍记得智净法师藏秘的方向。' },
    },
  },
  {
    id: 'char_baozi_wang',
    category: 'character',
    title: '王大娘 · 蒸笼包子铺',
    subtitle: '北街早点夜宵 · 暖灯白雾笼',
    actTag: '第 1 幕',
    assetKey: 'portrait_baozi_wang',
    lore: '在学堂与旧宅间支起竹蒸笼的热心大娘，乱世里曾虔诚祈愿镇上再无饥寒，如今她的蒸笼永不熄火，卖着鲜肉灌汤包与江南蟹粉小笼。',
    forms: {
      normal: { label: '表世界常态', desc: '系着沾满面粉的灰布围裙、笑眯眯端出热气腾腾竹笼的包子铺老板娘。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '竹笼翻涌冷白雾气，仍机械招呼夜行人趁热垫肚。' },
      eldritch: { label: '里世界二阶 · 雾笼执念', desc: '对“再不挨饿”的朴素祈愿在极乐梦里凝成散不尽的迷雾。' },
    },
  },
  {
    id: 'char_fortune_yuan',
    category: 'character',
    title: '袁半仙 · 铁口测字摊',
    subtitle: '长街玄学摊主 · 墨镜签筒折扇',
    actTag: '第 1–3 幕',
    assetKey: 'portrait_fortune_yuan',
    lore: '戴着圆框墨镜、手摇竹签筒的民国老卦师。整座灵佛镇只有他看穿了林小盏掌心那点未灭的“破执灯火”，在街南摆摊售卖灵签与桃木八卦符。',
    forms: {
      normal: { label: '表世界常态', desc: '身着青灰长衫、摇扇晃签的街头测字先生。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '竹签化作枯旧骨签，却仍为醒着的人指点生路。' },
      eldritch: { label: '里世界二阶 · 破字卦象', desc: '在漫天黑灰中替旅人占出唯一破局之卦。' },
    },
  },
  {
    id: 'char_newsboy_aming',
    category: 'character',
    title: '报童阿明 · 灵佛早报摊',
    subtitle: '街头号外报童 · 民国廿三年旧闻',
    actTag: '第 1–2 幕',
    assetKey: 'portrait_newsboy_aming',
    lore: '戴着报童鸭舌帽、背着帆布报袋的机灵少年，总在街口叫卖《灵佛晚报》与民国号外——翻开泛黄旧报，藏着古寺封山前的珍贵记事。',
    forms: {
      normal: { label: '表世界常态', desc: '满街挥舞油墨报纸、神采奕奕的少年报童。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '日复一日叫卖同一天“民国廿三年七月”的号外。' },
      eldritch: { label: '里世界二阶 · 墨迹旧魂', desc: '油墨字句化作飘飞纸页，拼凑出乱葬岗无名者的旧事。' },
    },
  },
  {
    id: 'char_flower_lian',
    category: 'character',
    title: '卖花姑娘 · 阿莲',
    subtitle: '江南水岸花摊 · 玉兰青莲艾草',
    actTag: '第 2 幕',
    assetKey: 'portrait_flower_lian',
    lore: '守在运河青石岸边的江南卖花姑娘，挎着竹篮售卖白玉兰、并蒂青莲、端午艾草束与干桂花香囊，常提醒过桥前往乱葬岗的旅人带束清香护心。',
    forms: {
      normal: { label: '表世界常态', desc: '身着青蓝绣边布衫、手拈白玉兰的温婉江南姑娘。' },
      drained: { label: '里世界一阶 · 阳气虚耗', desc: '立在浓雾水岸，篮中青莲却依旧散出澄澈冷香。' },
      eldritch: { label: '里世界二阶 · 渡岸净莲', desc: '于黑灰运河边守着最后一篮未枯的江南花草。' },
    },
  },
];

/** Maps every roaming street pixel resident onto their exact distinct character dialogue & portrait */
export function resolveStreetNeighbourDialogueId(neighbourId: string, costume: string): string {
  switch (neighbourId) {
    case 'courier':
    case 'letter':
      return 'npc_student_liang';
    case 'teacher':
      return 'npc_school_teacher';
    case 'teaBoat':
    case 'n6':
      return 'npc_jiang_boatman';
    case 'potter':
    case 'n3':
      return 'npc_geng_watchman';
    case 'herbalist':
      return 'npc_dr_sun';
    case 'silk':
      return 'npc_sun_paper';
    case 'tea':
    case 'n2':
      return 'npc_zhao_noodle';
    case 'scribe':
      return 'npc_monk_zhijing';
    case 'fruit':
    case 'n4':
      return 'npc_gu_elder';
    case 'plums':
      return 'npc_flower_lian';
    case 'porter':
      return 'npc_fortune_yuan';
    case 'kites':
      return 'npc_newsboy_aming';
    case 'n5':
      return 'npc_school_teacher';
    default:
      break;
  }
  if (costume === 'shopkeep' || costume === 'tea') return 'npc_zhao_noodle';
  if (costume === 'robe' || costume === 'lamp') return 'npc_geng_watchman';
  if (costume === 'boatman') return 'npc_jiang_boatman';
  if (costume === 'herb') return 'npc_dr_sun';
  if (costume === 'book') return 'npc_student_liang';
  if (costume === 'scroll') return 'npc_school_teacher';
  if (costume === 'fan') return 'npc_flower_lian';
  if (costume === 'basket') return 'npc_baozi_wang';
  if (costume === 'maiden') return 'npc_flower_lian';
  return 'npc_gu_elder';
}
