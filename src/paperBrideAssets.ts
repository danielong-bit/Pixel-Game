import portraitProtagonistUrl from './assets/images/pb_portrait_protagonist_1797323953660.jpg';
import portraitCraftsmanUrl from './assets/images/pb_portrait_craftsman_1797323954691.jpg';
import roomTempleBuddhaUrl from './assets/images/pb_room_temple_buddha_1797323956170.jpg';
import roomPaperShopUrl from './assets/images/pb_room_paper_shop_1797323957011.jpg';
import roomSchoolClassroomUrl from './assets/images/pb_room_school_classroom_1797323959201.jpg';
import roomLinAncestralUrl from './assets/images/pb_room_lin_ancestral_1797323958111.jpg';
import { registerBundledPaperBrideAssets } from './paperBrideStory';

export function initBundledPaperBrideAssets(): void {
  registerBundledPaperBrideAssets({
    portrait_protagonist: portraitProtagonistUrl,
    portrait_black_cat: portraitProtagonistUrl,
    portrait_craftsman: portraitCraftsmanUrl,
    portrait_boatman: portraitCraftsmanUrl,
    room_temple_buddha: roomTempleBuddhaUrl,
    room_paper_shop: roomPaperShopUrl,
    room_school_classroom: roomSchoolClassroomUrl,
    room_lin_residence: roomLinAncestralUrl,
  });
}
