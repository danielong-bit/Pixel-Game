/**
 * ============================================================================
 * 《阴雾古镇》可编辑剧本、解谜与美术替换配置表
 * 后续你发来最终故事、UI、角色与场景作画时，只需替换此文件或向
 * window.PAPER_BRIDE_ASSET_OVERRIDES 写入对应路径即可全局生效。
 * ============================================================================
 */

export interface AssetRegistry {
  portrait_protagonist: string;
  portrait_black_cat: string;
  portrait_craftsman: string;
  portrait_apothecary: string;
  portrait_teahouse: string;
  portrait_boatman: string;
  portrait_townsfolk: string;
  room_gate_arch: string;
  room_apothecary_tea: string;
  room_school_classroom: string;
  room_lin_residence: string;
  room_paper_shop: string;
  room_pier_dock: string;
  room_temple_buddha: string;
  room_mansion_ruin: string;
}

export const DEFAULT_PAPER_BRIDE_ASSETS: AssetRegistry = {
  portrait_protagonist: './assets/portrait_calm.png',
  portrait_black_cat: './assets/fp_cat.jpg',
  portrait_craftsman: './assets/fp_taoist.jpg',
  portrait_apothecary: './assets/fp_taoist.jpg',
  portrait_teahouse: './assets/fp_maiden.jpg',
  portrait_boatman: './assets/fp_taoist.jpg',
  portrait_townsfolk: './assets/fp_maiden.jpg',
  room_gate_arch: './assets/map_gate.jpg',
  room_apothecary_tea: './assets/fp_noodle.jpg',
  room_school_classroom: './assets/map_school_hall.jpg',
  room_lin_residence: './assets/map_lin_house.jpg',
  room_paper_shop: './assets/map_paper_shop.jpg',
  room_pier_dock: './assets/map_pier.jpg',
  room_temple_buddha: './assets/temple_stage_0.jpg',
  room_mansion_ruin: './assets/map_house.jpg',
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

export const STORY_META = {
  gameTitle: '阴雾古镇',
  subtitle: '民国残影 · 民俗悬疑解谜',
  protagonistName: '林栖',
  protagonistTitle: '失业旅人',
  blackCatName: '墨团',
  blackCatTitle: '异瞳黑猫',
  historicalDate: '民国二十三年七月十五',
};

export interface PuzzleItemDef {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  description: string;
  spiritNote: string;
  codexId: string;
}

export const PUZZLE_ITEMS: Record<string, PuzzleItemDef> = {
  cinnabar_powder: {
    id: 'cinnabar_powder',
    name: '安神朱砂粉',
    shortName: '朱砂粉',
    icon: '朱',
    description: '从百草堂老药柜取出的陈年朱砂，药香中混着淡淡焦木气。',
    spiritNote: '灵视下朱砂泛着微红微光，纸扎铺未点睛的纸人似乎正缺它。',
    codexId: 'relic_cinnabar',
  },
  school_copper_key: {
    id: 'school_copper_key',
    name: '民国旧铜钥',
    shortName: '旧铜钥',
    icon: '钥',
    description: '拴着褪色蓝布条的黄铜小钥匙，匙柄刻着「阴雾小学」四字。',
    spiritNote: '可用于开启古镇学校讲台上那只锈迹斑斑的铁皮日记盒。',
    codexId: 'relic_school_key',
  },
  gazetteer_page: {
    id: 'gazetteer_page',
    name: '《阴雾镇志》残页',
    shortName: '镇志残页',
    icon: '志',
    description: '民国二十三年手抄残页，记载了林氏宗祠牌位顺序与古寺异闻。',
    spiritNote: '页尾写着：「正中奉太公，左长右次，西偏外姓，末位无名。」',
    codexId: 'relic_gazetteer',
  },
  temple_ring_left: {
    id: 'temple_ring_left',
    name: '山门铜环 · 左半',
    shortName: '左铜环',
    icon: '左',
    description: '从林家老宅供桌暗格找到的半枚青铜狮头环，断口呈古旧锯齿状。',
    spiritNote: '还差纸扎铺保管的右半枚，合二为一才能开启古寺山门。',
    codexId: 'relic_gate_key',
  },
  temple_ring_right: {
    id: 'temple_ring_right',
    name: '山门铜环 · 右半',
    shortName: '右铜环',
    icon: '右',
    description: '纸扎铺点睛仪式后，从香案暗扣中取出的右半枚青铜狮头环。',
    spiritNote: '与左半枚扣合即可复原古寺山门铜环钥。',
    codexId: 'relic_gate_key',
  },
  temple_gate_key: {
    id: 'temple_gate_key',
    name: '古寺山门铜环钥',
    shortName: '山门铜钥',
    icon: '锁',
    description: '左右两半严丝合缝扣成完整的青铜狮头锁钥，沉甸甸带着寒意。',
    spiritNote: '携此钥与镇寺引魂香前往古寺山门，便可推开紧锁数十年的朱门。',
    codexId: 'relic_gate_key',
  },
  temple_incense: {
    id: 'temple_incense',
    name: '镇寺引魂香',
    shortName: '引魂香',
    icon: '香',
    description: '纸扎老匠藏在红灯后的三支线香，裹着褪色民国旧报。',
    spiritNote: '唯有在古寺大殿佛前燃起此香，佛像胸口的裂隙才会显露真形。',
    codexId: 'relic_incense',
  },
  pier_ferry_tally: {
    id: 'pier_ferry_tally',
    name: '水巷渡契 · 三叩谱',
    shortName: '三叩谱',
    icon: '谱',
    description: '码头河灯柱下压着的竹片渡契，背面记着大殿叩磬古法。',
    spiritNote: '叩磬顺序：「一叩问生（生），二叩问尘（尘），三叩开佛心（心）」。',
    codexId: 'relic_tally',
  },
  buddha_heart_relic: {
    id: 'buddha_heart_relic',
    name: '民国镇心残契',
    shortName: '镇心残契',
    icon: '契',
    description: '藏在裂隙金身佛像腹腔中的染灰地契与合照，落款：民国二十三年七月十五。',
    spiritNote: '全镇早在那场大火与瘟疫中化作废墟，执念凝成佛心，将误入的旅人留在了晴日幻境里。',
    codexId: 'relic_buddha_heart',
  },
};

export interface DialogueLine {
  speaker: 'left' | 'right';
  speakerName: string;
  normalText: string;
  spiritText?: string;
  emotion?: string;
}

export interface SpotlightDialogueDef {
  id: string;
  npcId: string;
  npcName: string;
  npcRole: string;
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
    npcRole: '随行黑猫 · 异瞳示警',
    npcPortraitKey: 'portrait_black_cat',
    codexId: 'char_black_cat',
    unlockSpiritOnFinish: true,
    lines: [
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '刚办完离职手续，刷到这座“民国网红古镇”的攻略，想着带墨团来散散心……可一进牌坊，手机就没信号了。',
        spiritText: '刚才还阳光明媚的大街，怎么一眨眼全成了灰蒙蒙的雨夜……',
      },
      {
        speaker: 'right',
        speakerName: STORY_META.blackCatName,
        normalText: '（黑猫弓起脊背，金绿异瞳死死盯着空无一人的红墙角，喉咙里发出低沉的呜咽。）',
        spiritText: '（墨团跃上石阶，瞳孔竖成细线——它的视线替你撕开了晴日滤镜，露出了古镇真正的模样。）',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '墨团，你在看什么？街上这些游客笑得好僵硬……而且刚才顺着黑猫的目光看过去，墙上居然闪过红字？',
        spiritText: '按 [Q] 就能借墨团的眼睛切换【灵视】！去镇口牌坊、街边各处铺子和大街行人处查查看，为什么大家都出不去了。',
      },
      {
        speaker: 'right',
        speakerName: STORY_META.blackCatName,
        normalText: '喵呜——（墨团用额头轻蹭你的手背。你顿时看清了空气中浮动的阴雾：现在随时可按 [Q] 开启/关闭灵视，点击任意建筑进入纸嫁衣特写调查！）',
        spiritText: '喵——（黑猫望向东边紧闭的阴雾古寺：一切异常的源头，就在那尊佛像之中。）',
      },
    ],
  },
  cat_alley: {
    id: 'cat_alley',
    npcId: 'black_cat',
    npcName: STORY_META.blackCatName,
    npcRole: '随行黑猫 · 灵视引路',
    npcPortraitKey: 'portrait_black_cat',
    codexId: 'char_black_cat',
    unlockSpiritOnFinish: true,
    lines: [
      {
        speaker: 'right',
        speakerName: STORY_META.blackCatName,
        normalText: '（黑猫墨团蹲在湿青石上，尾巴轻轻拍地，琥珀色双瞳倒映着朱红寺墙。）',
        spiritText: '（在灵视里，墨团周身浮着淡淡青光，正冲古寺大门与西侧牌坊轻叫。）',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '墨团的状态太不对劲了……不过只要盯着它的眼睛按 [Q] 开启灵视，就能看见这座网红古镇藏起来的另一面。',
        spiritText: '别怕墨团，咱们先去牌坊、百草堂、学校、林家老宅、纸扎铺和码头把线索找齐，再打开古寺山门。',
      },
    ],
  },
  npc_craftsman: {
    id: 'npc_craftsman',
    npcId: 'craftsman',
    npcName: '陈师傅',
    npcRole: '纸扎铺掌柜',
    npcPortraitKey: 'portrait_craftsman',
    codexId: 'char_craftsman',
    lines: [
      {
        speaker: 'right',
        speakerName: '陈师傅',
        normalText: '姑娘是来古镇打卡的吧？小店做的都是“非遗民俗文创”，拍完照趁早回客栈歇着，别去碰东边古寺的门。',
        spiritText: '……你居然带着黑猫进来了。民国二十三年那场火后，纸人替活人守着镇子，缺朱砂点睛，山门另一半铜环谁也拿不走。',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '陈师傅，我怎么觉得镇外的班车停运了？刚才走到牌坊那边，雾大得根本看不见出口。',
        spiritText: '民国二十三年？！这座古镇……难道早就毁灭了？那百草堂的朱砂粉，就是点睛的关键？',
      },
      {
        speaker: 'right',
        speakerName: '陈师傅',
        normalText: '呵呵，山里起雾常有的事。你要是好奇，进我纸扎铺的案台瞧瞧便是，可别乱动没画眼睛的纸人。',
        spiritText: '去百草堂药柜找【安神朱砂粉】吧。记着，牌坊石碑在灵视下刻着药柜的开锁数。',
      },
    ],
  },
  npc_apothecary: {
    id: 'npc_apothecary',
    npcId: 'apothecary',
    npcName: '许郎中',
    npcRole: '百草堂坐堂药师',
    npcPortraitKey: 'portrait_apothecary',
    codexId: 'char_apothecary',
    lines: [
      {
        speaker: 'right',
        speakerName: '许郎中',
        normalText: '这位小姐面色有些倦，是刚辞工出来散心吧？喝碗酸梅汤压压惊，咱们古镇最养人了。',
        spiritText: '……活人的脉象，多少年没摸到过了。镇子里的药柜锁着民国最后一罐朱砂，还有小学讲台的铜钥匙。',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '您怎么知道我失业来旅游的？还有，这铺子里的药柜怎么上了密码锁？',
        spiritText: '您刚才说民国最后一罐朱砂……牌坊那边的石碑上，是不是刻着打开药柜的线索？',
      },
      {
        speaker: 'right',
        speakerName: '许郎中',
        normalText: '猜的罢了。药柜三字锁按旧镇碑文排的，老朽年纪大了，记不清喽。',
        spiritText: '镇口牌坊的石碑上，藏着【贰 · 叁 · 柒】三个年份数。取走钥匙，去古镇学校看看民国镇志吧。',
      },
    ],
  },
  npc_teahouse: {
    id: 'npc_teahouse',
    npcId: 'teahouse_owner',
    npcName: '阿茶姐',
    npcRole: '网红茶面摊主',
    npcPortraitKey: 'portrait_teahouse',
    codexId: 'char_teahouse',
    lines: [
      {
        speaker: 'right',
        speakerName: '阿茶姐',
        normalText: '欢迎光临阴雾古镇！打卡拍照记得给五星好评哦，前面古寺今天“修缮闭馆”，游客都进不去呢。',
        spiritText: '……好评？哈哈，民国二十三年七月十五之后，哪还有什么游客。进来的人，最后都坐在佛像底下了。',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '修缮闭馆？可我刚才看到山门锁扣好像缺了一块，像是被人刻意拆成两半藏起来了。',
        spiritText: '佛像底下到底藏了什么，竟把一整座民国毁灭的镇子困在这里？',
      },
    ],
  },
  npc_boatman: {
    id: 'npc_boatman',
    npcId: 'boatman',
    npcName: '渡口哑舟翁',
    npcRole: '青雾运河老船夫',
    npcPortraitKey: 'portrait_boatman',
    codexId: 'char_boatman',
    lines: [
      {
        speaker: 'right',
        speakerName: '渡口哑舟翁',
        normalText: '（老船夫裹着蓑衣摇了摇头，手指缓缓指向运河下游的浓雾，船桨在水面划不出半点远去的波纹。）',
        spiritText: '（水面倒影里没有船夫的脸，只有一行浮在水上的苍白字迹：“河水早断流了，想破镇心幻境，须按河灯渡契三叩佛前铜磬。”）',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '船也开不出这座镇子吗……码头河灯柱底下好像压着一块竹片，我得凑近看看。',
        spiritText: '“三叩佛前铜磬”……先把码头河灯下的【水巷渡契】拿到手！',
      },
    ],
  },
  npc_passerby_book: {
    id: 'npc_passerby_book',
    npcId: 'town_passerby',
    npcName: '戴帽书生游客',
    npcRole: '古镇大街行人',
    npcPortraitKey: 'portrait_townsfolk',
    codexId: 'char_townsfolk',
    lines: [
      {
        speaker: 'right',
        speakerName: '戴帽书生游客',
        normalText: '这里还原民国风貌真逼真啊，连小学教室的木课桌都跟真的一样！就是讲台上的铁盒锁着打不开。',
        spiritText: '先生说今日放半天……可我已经在这条街走了九十多年，点名册上早就没有我了。',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '学校教室的铁盒锁着吗？说不定百草堂或者街边铺子里能找到旧钥匙。',
        spiritText: '脸色惨白得毫无血色……他根本不是来打卡的现代游客！',
      },
    ],
  },
  npc_passerby_fan: {
    id: 'npc_passerby_fan',
    npcId: 'town_passerby',
    npcName: '持扇旗袍姑娘',
    npcRole: '古镇大街行人',
    npcPortraitKey: 'portrait_townsfolk',
    codexId: 'char_townsfolk',
    lines: [
      {
        speaker: 'right',
        speakerName: '持扇旗袍姑娘',
        normalText: '小姐姐也是看了短视频来拍民国写真的吗？林家老宅的堂屋光线最出片啦，就是牌位摆得乱七八糟的。',
        spiritText: '风里全是香灰与焦炭味……林家祠堂的牌位错了一辈子，下面压着古寺半块锁环呢。',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '林家老宅就在南边水巷口，一会儿进去看看那排牌位有什么名堂。',
        spiritText: '在灵视里，连她的团扇都浸透了灰白水渍……她说祠堂牌位下藏着半块山门锁环！',
      },
    ],
  },
  npc_passerby_basket: {
    id: 'npc_passerby_basket',
    npcId: 'town_passerby',
    npcName: '挑筐卖果摊贩',
    npcRole: '古镇大街行人',
    npcPortraitKey: 'portrait_craftsman',
    codexId: 'char_townsfolk',
    lines: [
      {
        speaker: 'right',
        speakerName: '挑筐卖果摊贩',
        normalText: '刚摘的枇杷甜得很！姑娘买两斤带出镇吃吧——哦对了，今晚雾大，大巴车明天才发哦。',
        spiritText: '别数了……昨天也是明天发车，前天也是。没人走得出阴雾牌坊。',
      },
      {
        speaker: 'left',
        speakerName: STORY_META.protagonistName,
        normalText: '所有人都在说“明天发车”……我必须亲自去西边入镇牌坊和东边古寺查个清楚。',
        spiritText: '筐里的枇杷在灵视里全是干瘪纸果。这座镇子果然有问题！',
      },
    ],
  },
};

export type MinigameType = 'dial_apothecary' | 'tablets_lin' | 'eye_paper_shop' | 'chime_buddha';

export interface RoomHotspotDef {
  id: string;
  label: string;
  /** Percentage coordinates (0-100) over the 16:9 Paper Bride painting */
  x: number;
  y: number;
  w: number;
  h: number;
  spiritOnly?: boolean;
  /** What happens on click */
  normalInspect: string;
  spiritInspect: string;
  requiredItem?: string;
  wrongItemHint?: string;
  grantsItems?: string[];
  triggersMinigame?: MinigameType;
  triggersDialogue?: string;
  solvedFlag?: string;
  solvedText?: string;
  triggersFinale?: boolean;
}

export interface PaperBrideRoomDef {
  id: string;
  buildingEntityIds: string[];
  title: string;
  subtitle: string;
  assetKey: keyof AssetRegistry;
  codexId: string;
  requiresTempleUnlock?: boolean;
  ambienceNote: string;
  spiritAmbienceNote: string;
  hotspots: RoomHotspotDef[];
}

export const PAPER_BRIDE_ROOMS: Record<string, PaperBrideRoomDef> = {
  gate_arch: {
    id: 'gate_arch',
    buildingEntityIds: ['street_to_gate'],
    title: '入镇牌坊 · 浓雾镇口',
    subtitle: '表界网红打卡口 / 里界民国残碑',
    assetKey: 'room_gate_arch',
    codexId: 'scene_gate',
    ambienceNote: '来时的盘山路被乳白色浓雾彻底吞没，大巴站牌上的班次表一片空白。',
    spiritAmbienceNote: '【灵视】朱红牌坊剥落成焦黑残木，路旁立着一块刻满朱砂血字的民国石碑。',
    hotspots: [
      {
        id: 'gate_mist_road',
        label: '镇口迷雾退路',
        x: 34,
        y: 34,
        w: 32,
        h: 34,
        normalInspect: '浓雾像一堵湿冷的墙挡住去路，往前走了十步又莫名绕回了牌坊底下……进来的人，真的出不去了。',
        spiritInspect: '雾墙里回荡着低沉的佛钟声。似乎只要佛像里的执念不散，镇口就永远不会放人离开。',
      },
      {
        id: 'gate_republic_stele',
        label: '旧镇石碑（灵视显字）',
        x: 11,
        y: 52,
        w: 22,
        h: 36,
        normalInspect: '石碑表面风化严重，只隐约刻着“阴雾古镇景区重修记”。试试按 [Q] 借黑猫的灵视看看！',
        spiritInspect: '石碑褪去新漆，显出民国血墨刻文：「民国【贰】【叁】年【柒】月十五，疫火焚镇，百草封柜以镇魂。」——药柜三字锁密码正是：贰 · 叁 · 柒！',
        solvedFlag: 'read_gate_stele',
      },
      {
        id: 'gate_notice',
        label: '褪色旅游告示',
        x: 68,
        y: 52,
        w: 21,
        h: 34,
        normalInspect: '景区导览牌写着：推荐打卡百草堂、民国小学、林家老宅、纸扎铺与青雾码头；东侧阴雾古寺暂未开放。',
        spiritInspect: '导览牌背后被人用指甲刻满同一句话：“别信晴天，去百草堂开药柜，去学校翻镇志。”',
      },
    ],
  },
  apothecary_tea: {
    id: 'apothecary_tea',
    buildingEntityIds: ['street_apothecary', 'noodle'],
    title: '百草堂药铺 · 茶面摊',
    subtitle: '旧木药柜与民国账台',
    assetKey: 'room_apothecary_tea',
    codexId: 'scene_apothecary',
    ambienceNote: '木案上冒着热茶白气，一旁摆着上了三字黄铜转盘锁的旧式百草药柜。',
    spiritAmbienceNote: '【灵视】热茶瞬间凝成冷灰水，药柜暗格透出微弱的朱砂红光。',
    hotspots: [
      {
        id: 'apoth_cabinet',
        label: '三字锁百草药柜',
        x: 56,
        y: 26,
        w: 32,
        h: 44,
        normalInspect: '一只年代久远的百草药柜，铜锁需要拨对三个汉字年份数（提示藏在西边入镇牌坊的石碑里）。',
        spiritInspect: '朱砂气味从柜缝渗出！拨对牌坊石碑上的民国三字密码【贰 · 叁 · 柒】即可开启。',
        triggersMinigame: 'dial_apothecary',
        solvedFlag: 'solved_apothecary_dial',
        solvedText: '药柜暗格已打开，里面的【安神朱砂粉】和【民国旧铜钥】都已收进道具栏。',
      },
      {
        id: 'apoth_tea_counter',
        label: '茶摊老板娘与郎中',
        x: 12,
        y: 34,
        w: 32,
        h: 46,
        normalInspect: '向铺中坐堂的许郎中打听古镇来历。',
        spiritInspect: '在灵视下再度追问许郎中，他或许会吐露民国旧事。',
        triggersDialogue: 'npc_apothecary',
      },
      {
        id: 'apoth_prescription',
        label: '压在茶碗下的旧方子',
        x: 24,
        y: 74,
        w: 28,
        h: 20,
        normalInspect: '一张泛黄的茶单，背面好像用隐形药水写了什么，平时看不清。',
        spiritInspect: '灵视下显出墨迹：「朱砂予纸铺点睛，铜钥启学堂铁匣；双环合璧，方叩山门。」',
      },
    ],
  },
  school_classroom: {
    id: 'school_classroom',
    buildingEntityIds: ['street_to_school'],
    title: '古镇学校 · 民国旧教室',
    subtitle: '讲台铁盒与黑板残字',
    assetKey: 'room_school_classroom',
    codexId: 'scene_school',
    ambienceNote: '午后斜阳穿过木格窗，讲台上摆着一只带黄铜挂锁的生锈铁皮日记盒。',
    spiritAmbienceNote: '【灵视】教室骤然沉入冷绿雾色，斑驳黑板上浮现出鲜红的民国粉笔字。',
    hotspots: [
      {
        id: 'school_iron_box',
        label: '讲台上锁铁皮盒',
        x: 38,
        y: 56,
        w: 26,
        h: 30,
        requiredItem: 'school_copper_key',
        wrongItemHint: '这把黄铜挂锁锈死了，需要印着「阴雾小学」的【民国旧铜钥】才能打开（先查百草堂药柜）。',
        normalInspect: '讲台中央的锈铁盒牢牢锁着，锁孔细小，像是配着民国时期的老式铜钥匙。',
        spiritInspect: '铁盒缝隙里夹着一角泛黄线装书页——正是失落的民国镇志！选中底部【民国旧铜钥】点击此处开启。',
        grantsItems: ['gazetteer_page'],
        solvedFlag: 'opened_school_box',
        solvedText: '锈铁盒已打开，你取出了珍贵的【《阴雾镇志》残页】。',
      },
      {
        id: 'school_blackboard',
        label: '教室旧黑板（灵视显序）',
        x: 19,
        y: 26,
        w: 31,
        h: 25,
        normalInspect: '黑板上写着模糊的“民国旧学堂拍照打卡点”，粉笔灰落得很厚。按 [Q] 开启灵视细看。',
        spiritInspect: '血色粉笔字缓缓浮现：「林氏祠堂五尊牌位切莫错序——自左至右：【外姓 → 长房 → 太公 → 次房 → 无名】！」',
        solvedFlag: 'read_school_board',
      },
      {
        id: 'school_desk_note',
        label: '讲台毛笔与点名册',
        x: 64,
        y: 66,
        w: 24,
        h: 24,
        normalInspect: '民国二十三年七月十五的最后一页点名册，后面所有日期都撕碎了。',
        spiritInspect: '点名册页脚用朱笔圈着：“全镇停课避灾，唯古寺钟声彻夜未歇。”',
      },
    ],
  },
  lin_residence: {
    id: 'lin_residence',
    buildingEntityIds: ['street_to_lin_house'],
    title: '林家老宅 · 祠堂堂屋',
    subtitle: '五尊祖先牌位、铜镜与暗格',
    assetKey: 'room_lin_residence',
    codexId: 'scene_lin_house',
    ambienceNote: '两支红烛在黑漆供桌上轻轻晃动，五尊木牌位摆放得凌乱不堪。',
    spiritAmbienceNote: '【灵视】铜镜映出的不是你，而是大火后坍塌的民国残梁；牌位底座暗扣闪烁着青铜光。',
    hotspots: [
      {
        id: 'lin_tablets',
        label: '五尊祖先牌位（归序机关）',
        x: 33,
        y: 24,
        w: 38,
        h: 36,
        normalInspect: '五尊牌位顺序被打乱了，底座卡在木槽里。若不知正确排法，可先去古镇学校教室用灵视查黑板与镇志。',
        spiritInspect: '按学校黑板与镇志残页的顺序【外姓 · 长房 · 太公 · 次房 · 无名】排齐五尊牌位，供桌暗格便会弹开！',
        triggersMinigame: 'tablets_lin',
        solvedFlag: 'solved_lin_tablets',
        solvedText: '五尊牌位已归正，供桌下方传来了清晰的木榫弹开声！',
      },
      {
        id: 'lin_mirror',
        label: '供桌古铜镜',
        x: 18,
        y: 23,
        w: 15,
        h: 38,
        normalInspect: '一面斑驳的民国妆台铜镜，镜面蒙灰，隐约映出你身后的红灯。',
        spiritInspect: '镜中浮现民国二十三年的老宅残影：有人将一枚狮头铜环掰成两半，一半藏入林氏供桌抽屉，另一半送往隔壁纸扎铺！',
      },
      {
        id: 'lin_drawer',
        label: '供桌下方暗格抽屉',
        x: 44,
        y: 72,
        w: 27,
        h: 24,
        normalInspect: '暗格被牌位底座的木栓死死卡住，必须先排对上方五尊祖先牌位才能拉开。',
        spiritInspect: '木栓正连着上方牌位槽位，排齐牌位就能取出里面的【山门铜环 · 左半】！',
        solvedFlag: 'took_lin_ring',
        solvedText: '暗格里已空，【山门铜环 · 左半】已收入囊中。',
      },
    ],
  },
  paper_shop: {
    id: 'paper_shop',
    buildingEntityIds: ['street_to_paper_shop'],
    title: '纸扎铺 · 朱砂工作台',
    subtitle: '红灯纸人与点睛案台',
    assetKey: 'room_paper_shop',
    codexId: 'scene_paper_shop',
    ambienceNote: '满架红灯映得纸人面色绯红，案台右侧躺着一对尚未画眼睛的素白纸童。',
    spiritAmbienceNote: '【灵视】纸人的头微微转向你的方向，黄符下压着古寺引魂香的暗记。',
    hotspots: [
      {
        id: 'paper_effigies',
        label: '未点睛素白纸人（点睛机关）',
        x: 58,
        y: 60,
        w: 32,
        h: 30,
        requiredItem: 'cinnabar_powder',
        wrongItemHint: '砚台里的朱砂已经干涸发黑，必须先选中百草堂取来的【安神朱砂粉】才能为纸人点睛。',
        normalInspect: '一对做工极精巧的男女纸人，脸上唯独空着双眼。案边朱砂碟早已干涸。',
        spiritInspect: '选中【安神朱砂粉】点击此处调墨，完成纸人点睛仪式，就能取得陈师傅封存的【山门铜环 · 右半】与【镇寺引魂香】！',
        triggersMinigame: 'eye_paper_shop',
        solvedFlag: 'solved_paper_eyes',
        solvedText: '朱砂点睛已毕，暗扣弹开——【山门铜环 · 右半】与【镇寺引魂香】均已取走。',
      },
      {
        id: 'paper_craftsman_talk',
        label: '与纸扎铺陈师傅交谈',
        x: 58,
        y: 22,
        w: 24,
        h: 34,
        normalInspect: '询问陈师傅关于纸扎铺与古寺山门的旧事。',
        spiritInspect: '在灵视下追问陈师傅，看看他守着这间铺子究竟在等什么。',
        triggersDialogue: 'npc_craftsman',
      },
      {
        id: 'paper_talismans',
        label: '案中黄纸符箓',
        x: 42,
        y: 64,
        w: 16,
        h: 24,
        normalInspect: '一叠画着安镇符纹的黄纸，笔锋凌厉，看着不像景区纪念品。',
        spiritInspect: '符背小字写着：「点睛忌乱，先点左阳眉心，再点右阴双目，末落朱唇定魂。」',
      },
    ],
  },
  pier_dock: {
    id: 'pier_dock',
    buildingEntityIds: ['street_to_pier'],
    title: '青雾码头 · 河灯水龛',
    subtitle: '乌篷渡船与静水渡契',
    assetKey: 'room_pier_dock',
    codexId: 'scene_pier',
    ambienceNote: '古桥下的运河波光粼粼，一叶乌篷船在河面缓缓往返，岸边立着引魂河灯柱。',
    spiritAmbienceNote: '【灵视】河水静止如漆黑铜镜，引魂河灯底下浮现出淡青色古磬敲击乐谱。',
    hotspots: [
      {
        id: 'pier_lantern_tally',
        label: '引魂河灯柱（取三叩谱）',
        x: 12,
        y: 34,
        w: 24,
        h: 42,
        normalInspect: '石雕河灯柱底座缝里卡着一块旧竹牌，上面字迹被青苔盖住。试着开启 [Q] 灵视查看并拾取！',
        spiritInspect: '灵视照出清晰刻痕：「佛前铜磬三叩序：生 → 尘 → 心」！你顺手将【水巷渡契 · 三叩谱】收入道具栏。',
        grantsItems: ['pier_ferry_tally'],
        solvedFlag: 'took_pier_tally',
        solvedText: '你已经记下并收好了【水巷渡契 · 三叩谱】：生 → 尘 → 心。',
      },
      {
        id: 'pier_boatman_talk',
        label: '乌篷船 · 哑舟翁',
        x: 46,
        y: 44,
        w: 32,
        h: 34,
        normalInspect: '走近岸边与沉默的摆渡老翁交谈。',
        spiritInspect: '在灵视下观察乌篷船与水面诡异的倒影。',
        triggersDialogue: 'npc_boatman',
      },
      {
        id: 'pier_arch_bridge',
        label: '远方石拱桥与河雾',
        x: 44,
        y: 12,
        w: 34,
        h: 26,
        normalInspect: '石拱桥通往东侧荒坡，河面上的乌篷小舟来回摆渡，却始终驶不出河湾。',
        spiritInspect: '桥洞水波倒映着古寺飞檐——整条运河早在民国那年便干涸改道了。',
      },
    ],
  },
  mansion_ruin: {
    id: 'mansion_ruin',
    buildingEntityIds: ['street_to_mansion'],
    title: '神秘旧宅 · 民国报社遗址',
    subtitle: '半掩的旧木门与褪色号外',
    assetKey: 'room_mansion_ruin',
    codexId: 'scene_mansion',
    ambienceNote: '紧挨学校的一栋破旧洋楼，门口挂着“危房勿入”木牌，屋檐下垂着褪色灯笼。',
    spiritAmbienceNote: '【灵视】墙缝间贴满民国二十三年的《阴雾日报》号外，字字触目惊心。',
    hotspots: [
      {
        id: 'mansion_newspaper',
        label: '墙面民国旧报号外',
        x: 34,
        y: 30,
        w: 34,
        h: 44,
        normalInspect: '几张泡烂的旧报纸糊在砖墙上，只看得见模糊的铅字标题。按 [Q] 开启灵视辨认。',
        spiritInspect: '《阴雾日报 · 民国二十三年七月十六日停刊号》：「昨夜古寺雷火烧及全镇，幸存者皆入大雄宝殿祈愿……此后阴雾不散，外县志书已除阴雾镇名。」',
        solvedFlag: 'read_mansion_news',
      },
      {
        id: 'mansion_cat_scratch',
        label: '门槛黑猫爪印',
        x: 22,
        y: 72,
        w: 52,
        h: 22,
        normalInspect: '门槛上留着几道新鲜的小猫爪痕，墨团在这里焦躁地转了一圈。',
        spiritInspect: '爪痕旁浮出墨团的通灵微光：所有线索都指向东侧的【阴雾古寺】与大殿佛像。',
      },
    ],
  },
  temple_buddha: {
    id: 'temple_buddha',
    buildingEntityIds: ['street_to_alley', 'street_to_temple_gate'],
    title: '阴雾古寺 · 大雄宝殿佛像前',
    subtitle: '裂隙金身、青铜香炉与镇魂古磬',
    assetKey: 'room_temple_buddha',
    codexId: 'scene_temple',
    requiresTempleUnlock: true,
    ambienceNote: '古寺大门终于开启。幽暗的大雄宝殿里，巍峨的金身佛像胸口竟有一道深不见底的裂痕。',
    spiritAmbienceNote: '【灵视】整座古镇的雾气正源源不断从佛像胸口裂痕涌出——里面藏着民国古镇的全部真相！',
    hotspots: [
      {
        id: 'temple_censer',
        label: '供台青铜香炉',
        x: 23,
        y: 56,
        w: 15,
        h: 24,
        requiredItem: 'temple_incense',
        wrongItemHint: '香炉里只剩冰冷残灰，请先选中纸扎铺取得的【镇寺引魂香】敬香。',
        normalInspect: '三足青铜香炉尚未燃香。选中底部道具栏的【镇寺引魂香】点击此处点燃。',
        spiritInspect: '青烟若起，便可借香火映出佛心暗格。请用【镇寺引魂香】敬香！',
        solvedFlag: 'temple_incense_lit',
        solvedText: '三支【镇寺引魂香】已袅袅燃起，烟柱笔直飘向佛像胸口裂隙。',
      },
      {
        id: 'temple_chime',
        label: '供台铜磬与木槌（三叩机关）',
        x: 36,
        y: 62,
        w: 12,
        h: 20,
        normalInspect: '一只包浆温润的古铜磬，需按码头河灯渡契的古法顺序叩响三次。',
        spiritInspect: '依【水巷渡契 · 三叩谱】按「生 → 尘 → 心」叩响铜磬，即可松动佛像暗扣！',
        triggersMinigame: 'chime_buddha',
        solvedFlag: 'solved_buddha_chime',
        solvedText: '三声清越磬音回荡大殿，金身佛像胸口的暗格发出了喀哒轻响！',
      },
      {
        id: 'temple_buddha_crack',
        label: '裂隙金身佛像（终章真相）',
        x: 52,
        y: 6,
        w: 32,
        h: 64,
        normalInspect: '佛像低眉垂目，胸口金漆剥落处藏着一道深邃裂隙。需先敬香、叩磬并按 [Q] 开启灵视，方能探明内中秘辛。',
        spiritInspect: '灵视中，佛像腹腔内赫然封印着一卷散发微光的民国残契与全镇魂火！',
        triggersFinale: true,
      },
    ],
  },
};

export interface CodexEntryDef {
  id: string;
  category: 'character' | 'scene' | 'relic';
  title: string;
  subtitle: string;
  assetKey: keyof AssetRegistry;
  defaultUnlocked?: boolean;
  normalBio: string;
  spiritTruth: string;
}

export const CODEX_ENTRIES: CodexEntryDef[] = [
  // 角色画卷
  {
    id: 'char_protagonist',
    category: 'character',
    title: STORY_META.protagonistName,
    subtitle: '失业旅人 · 误入古镇者',
    assetKey: 'portrait_protagonist',
    defaultUnlocked: true,
    normalBio: '刚刚失去工作的年轻旅人，原想趁空档来网红民国古镇散心，却发现手机断网、退路被大雾封死。',
    spiritTruth: '唯有她怀中的黑猫能撕开古镇的晴日幻象。冷静细心的观察力，是她走出民国残影的唯一依凭。',
  },
  {
    id: 'char_black_cat',
    category: 'character',
    title: STORY_META.blackCatName,
    subtitle: '异瞳黑猫 · 灵视引路者',
    assetKey: 'portrait_black_cat',
    defaultUnlocked: true,
    normalBio: '林栖收养的纯黑小猫，平时温顺粘人，踏入阴雾古镇牌坊后却频频对着空处炸毛低吼。',
    spiritTruth: '通灵异瞳映出民国二十三年的真实光景，借它的视线按下 [Q] 即可切换表里双界。',
  },
  {
    id: 'char_craftsman',
    category: 'character',
    title: '纸扎铺 · 陈师傅',
    subtitle: '守铺老匠 · 铜环保管人',
    assetKey: 'portrait_craftsman',
    normalBio: '自称经营非遗纸扎文创的和蔼老人，提醒旅人天黑莫近古寺山门。',
    spiritTruth: '民国大火后以纸人代活人守街的老匠，将古寺半枚铜环与引魂香封在案台，等待有缘人点睛取走。',
  },
  {
    id: 'char_apothecary',
    category: 'character',
    title: '百草堂 · 许郎中',
    subtitle: '旧镇药师 · 守柜人',
    assetKey: 'portrait_apothecary',
    normalBio: '在百草堂坐诊的老中医，一眼看出林栖奔波疲惫，笑着递上酸梅汤。',
    spiritTruth: '在民国瘟疫与大火中未能救下全镇的旧药师，把最后一罐安神朱砂与小学铜钥锁进三字药柜。',
  },
  {
    id: 'char_teahouse',
    category: 'character',
    title: '茶面摊 · 阿茶姐',
    subtitle: '网红街摊主',
    assetKey: 'portrait_teahouse',
    normalBio: '热情招呼游客打卡拍照、打五星好评的茶面摊主，总说古寺在修缮闭馆。',
    spiritTruth: '被困在同一天里的旧镇茶娘，日复一日端出早已冰冷的清茶，却再也等不到真正的客人。',
  },
  {
    id: 'char_boatman',
    category: 'character',
    title: '运河 · 哑舟翁',
    subtitle: '青雾码头摆渡人',
    assetKey: 'portrait_boatman',
    normalBio: '沉默寡言的乌篷船夫，无论划多久都在石拱桥与码头间往返。',
    spiritTruth: '他守护着写有古寺三叩谱的水巷渡契，等待能够平息佛心执念、让运河重归流动的旅人。',
  },
  {
    id: 'char_townsfolk',
    category: 'character',
    title: '古镇游客与旧民',
    subtitle: '大街行人 · 表里双相',
    assetKey: 'portrait_townsfolk',
    normalBio: '晴日大街上说说笑笑的旗袍姑娘、挑筐摊贩与打卡书生，让小镇显得热闹非凡。',
    spiritTruth: '灵视下皆化作面色苍白的民国故魂。他们并无恶意，只是被佛像执念困在了毁灭前的那一日。',
  },

  // 场景绘卷
  {
    id: 'scene_gate',
    category: 'scene',
    title: '入镇牌坊 · 民国残碑',
    subtitle: '场景作画 · 镇口雾障',
    assetKey: 'room_gate_arch',
    normalBio: '古镇西口的青石大牌坊，是所有游客打卡的第一站，背后却横亘着永远走不出的白雾。',
    spiritTruth: '灵视下露出民国二十三年七月十五的纪年石碑，暗藏百草堂三字药柜密码【贰 · 叁 · 柒】。',
  },
  {
    id: 'scene_apothecary',
    category: 'scene',
    title: '百草堂与茶面摊',
    subtitle: '场景作画 · 街市烟火',
    assetKey: 'room_apothecary_tea',
    normalBio: '热气腾腾的深夜茶面摊与紧邻的老药铺，是整条大街最具烟火气的角落。',
    spiritTruth: '老药柜里锁着能破纸人幻阵的安神朱砂，以及开启民国小学尘封日记的黄铜钥匙。',
  },
  {
    id: 'scene_school',
    category: 'scene',
    title: '古镇学校 · 民国教室',
    subtitle: '场景作画 · 尘封讲台',
    assetKey: 'room_school_classroom',
    normalBio: '保留着民国木课桌与绿漆黑板的旧校舍，阳光斜照进窗格，静得听得见尘埃落地。',
    spiritTruth: '黑板在灵视下浮现林氏牌位归序口诀，讲台铁盒内珍藏着《阴雾镇志》最后残页。',
  },
  {
    id: 'scene_lin_house',
    category: 'scene',
    title: '林家老宅 · 祠堂堂屋',
    subtitle: '场景作画 · 供桌铜镜',
    assetKey: 'room_lin_residence',
    normalBio: '黑漆雕花供桌、红烛与古铜镜，五尊林氏牌位在微光中默默伫立。',
    spiritTruth: '铜镜映出民国火灾残骸，依镇志归正五尊牌位即可开启隐藏木屉，取得左半枚山门铜环。',
  },
  {
    id: 'scene_paper_shop',
    category: 'scene',
    title: '纸扎铺 · 朱砂工作台',
    subtitle: '场景作画 · 红灯点睛',
    assetKey: 'room_paper_shop',
    normalBio: '挂满朱红纸灯的老作坊，案上摆着干涸砚台、竹笔、黄符与一对未点睛的素白纸童。',
    spiritTruth: '以百草堂朱砂为纸童依序点睛后，暗扣弹开，献出右半枚山门铜环与三支镇寺引魂香。',
  },
  {
    id: 'scene_pier',
    category: 'scene',
    title: '青雾码头 · 运河古桥',
    subtitle: '场景作画 · 舟行河灯',
    assetKey: 'room_pier_dock',
    normalBio: '青石拱桥跨过碧色运河，乌篷小船载着暖黄灯火在河面往返，如画如梦。',
    spiritTruth: '河灯石柱下藏着【水巷渡契 · 三叩谱】，记着叩响古寺佛前铜磬的唯一法门。',
  },
  {
    id: 'scene_mansion',
    category: 'scene',
    title: '神秘旧宅 · 报社遗址',
    subtitle: '场景作画 · 民国号外',
    assetKey: 'room_mansion_ruin',
    normalBio: '紧挨学校的破旧洋楼，大门紧锁，外墙贴满被雨水泡烂的陈年纸张。',
    spiritTruth: '墙上残存民国二十三年七月十六日《阴雾日报》停刊号外，亲笔证实古镇早已从县志除名。',
  },
  {
    id: 'scene_temple',
    category: 'scene',
    title: '阴雾古寺 · 大雄宝殿',
    subtitle: '场景作画 · 裂隙佛像',
    assetKey: 'room_temple_buddha',
    normalBio: '高墙紧锁的红漆古寺，唯有集齐双半山门铜环与引魂香，方能推门踏入佛殿。',
    spiritTruth: '裂隙金身佛像中封存着全镇毁灭前的最后执念，揭开暗格便能令沉睡百年的古镇真正安息。',
  },

  // 证物与线索
  {
    id: 'relic_cinnabar',
    category: 'relic',
    title: '安神朱砂粉',
    subtitle: '证物 · 百草堂药柜',
    assetKey: 'room_apothecary_tea',
    normalBio: '封存在旧瓷罐里的天然辰砂，色泽沉郁。',
    spiritTruth: '既是压惊良药，也是纸扎铺为素白纸童点睛破阵的必备引墨。',
  },
  {
    id: 'relic_school_key',
    category: 'relic',
    title: '民国旧铜钥',
    subtitle: '证物 · 阴雾小学讲台钥',
    assetKey: 'room_school_classroom',
    normalBio: '刻着「阴雾小学」的黄铜小钥匙。',
    spiritTruth: '打开教室讲台铁盒，让民国二十三年的镇志残页重见天日。',
  },
  {
    id: 'relic_gazetteer',
    category: 'relic',
    title: '《阴雾镇志》残页',
    subtitle: '证物 · 民国手抄史料',
    assetKey: 'room_lin_residence',
    normalBio: '泛黄残缺的地方志书页，字迹工整隽秀。',
    spiritTruth: '记述了林氏祠堂五尊牌位的正统排布，也首次点破古寺佛像藏秘之说。',
  },
  {
    id: 'relic_gate_key',
    category: 'relic',
    title: '古寺山门铜环钥',
    subtitle: '证物 · 左右双环合璧',
    assetKey: 'room_temple_buddha',
    normalBio: '分别藏于林家祠堂与纸扎铺的两半青铜狮头环，合而为一严丝合缝。',
    spiritTruth: '民国幸存者刻意拆环封门，只怕外人惊扰佛像内封印的毁镇执念。',
  },
  {
    id: 'relic_incense',
    category: 'relic',
    title: '镇寺引魂香',
    subtitle: '证物 · 纸扎铺封存三支香',
    assetKey: 'room_paper_shop',
    normalBio: '裹在民国旧报里的三支古香，燃之微苦。',
    spiritTruth: '在佛前青铜炉中燃起此香，烟柱会指引裂隙佛心的所在。',
  },
  {
    id: 'relic_tally',
    category: 'relic',
    title: '水巷渡契 · 三叩谱',
    subtitle: '证物 · 码头河灯竹牌',
    assetKey: 'room_pier_dock',
    normalBio: '青雾码头河灯柱下拾获的旧竹片渡契。',
    spiritTruth: '背面刻着大殿古磬的三叩法诀：生 → 尘 → 心。',
  },
  {
    id: 'relic_buddha_heart',
    category: 'relic',
    title: '民国镇心残契',
    subtitle: '终章证物 · 佛像腹腔真相',
    assetKey: 'room_temple_buddha',
    normalBio: '落款「民国二十三年七月十五」的全镇合影与焦边地契。',
    spiritTruth: '这座“网红古镇”本已毁于民国大火。佛像聚拢了全镇不愿离散的念想，而你与黑猫的到来，终于替他们送上了迟到百年的告别。',
  },
];

/** Maps roaming street pixel neighbour IDs/costumes to interactive spotlight dialogues */
export function resolveStreetNeighbourDialogueId(neighbourId: string, costume: string): string {
  if (costume === 'herb') return 'npc_apothecary';
  if (costume === 'tea') return 'npc_teahouse';
  if (costume === 'lamp') return 'npc_craftsman';
  if (costume === 'book' || costume === 'scroll') return 'npc_passerby_book';
  if (costume === 'fan') return 'npc_passerby_fan';
  if (neighbourId === 'teaBoat') return 'npc_boatman';
  return 'npc_passerby_basket';
}
