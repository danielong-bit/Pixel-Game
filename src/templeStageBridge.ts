import * as templeStageLogic from './templeStageLogic';
import * as templeSpatialEngine from './templeSpatialEngine';
import * as rpgUiLogic from './rpgUiLogic';
import * as yinwuMapData from './yinwuMapData';
import * as yinwuMapRenderer from './yinwuMapRenderer';
import * as sceneSpatialSystem from './sceneSpatialSystem';
import { TempleSpatialWebGLPass } from './templeSpatialWebGL';

declare global {
  interface Window {
    __TEMPLE_STAGE_LOGIC__?: typeof templeStageLogic;
    __TEMPLE_SPATIAL__?: typeof templeSpatialEngine & {
      TempleSpatialWebGLPass: typeof TempleSpatialWebGLPass;
    };
    __RPG_UI_LOGIC__?: typeof rpgUiLogic;
    __YINWU_MAP__?: typeof yinwuMapData & typeof yinwuMapRenderer;
    __SCENE_SPATIAL__?: typeof sceneSpatialSystem;
  }
}

window.__TEMPLE_STAGE_LOGIC__ = templeStageLogic;
window.__TEMPLE_SPATIAL__ = {
  ...templeSpatialEngine,
  TempleSpatialWebGLPass,
};
window.__RPG_UI_LOGIC__ = rpgUiLogic;
window.__YINWU_MAP__ = {
  ...yinwuMapData,
  ...yinwuMapRenderer,
};
window.__SCENE_SPATIAL__ = sceneSpatialSystem;
