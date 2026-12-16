import portraitProtagonistUrl from './assets/images/pb_portrait_protagonist_1797323953660.jpg';
import roomTempleBuddhaUrl from './assets/images/pb_room_temple_buddha_1797323956170.jpg';
import roomPaperShopUrl from './assets/images/pb_room_paper_shop_1797323957011.jpg';
import roomSchoolClassroomUrl from './assets/images/pb_room_school_classroom_1797323959201.jpg';
import roomLinAncestralUrl from './assets/images/pb_room_lin_ancestral_1797323958111.jpg';
import { registerBundledPaperBrideAssets } from './paperBrideStory';

export function initBundledPaperBrideAssets(): void {
  registerBundledPaperBrideAssets({
    portrait_protagonist: '/assets/mingdeng/lin_halfbody.png',
    portrait_black_cat: portraitProtagonistUrl,
    portrait_sun_paper: '/assets/mingdeng/npc_sun_normal.png',
    portrait_zhao_noodle: '/assets/mingdeng/npc_zhao_normal.png',
    portrait_monk_zhijing: '/assets/mingdeng/npc_monk_normal.png',
    portrait_geng_watchman: '/assets/mingdeng/npc_geng_normal.png',
    portrait_school_teacher: '/assets/mingdeng/npc_shen_normal.png',
    portrait_dr_sun: '/assets/mingdeng/npc_doctor_normal.png',
    portrait_boatman_jiang: '/assets/mingdeng/npc_jiang_normal.png',
    portrait_gu_elder: '/assets/mingdeng/npc_gu_normal.png',
    room_lin_residence: roomLinAncestralUrl,
    room_paper_shop: roomPaperShopUrl,
    room_school_classroom: roomSchoolClassroomUrl,
    room_temple_buddha: roomTempleBuddhaUrl,
  });
}
