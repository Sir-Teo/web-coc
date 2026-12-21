/**
 * The parts of Phaser the game uses, for production builds (see vite-phaser-engine.mjs).
 *
 * Phaser's published bundle is one pre-built module no bundler can shake: it carries both physics
 * engines, tilemaps, particles, the sound managers and the Canvas renderer to every player. This
 * entry follows Phaser's own `src/phaser-core.js`, its supported route to a custom build.
 *
 * Code under `src/` keeps importing `phaser` with its published types. Using a class, factory
 * (`scene.add.x`) or loader (`scene.load.x`) for the first time needs a line here;
 * tests/phaser-engine.test.ts fails and names whatever is missing.
 */

const CONST = require('../node_modules/phaser/src/const');
const Extend = require('../node_modules/phaser/src/utils/object/Extend');

// Scene plugins and factories register themselves when their module runs.
require('../node_modules/phaser/src/events/EventEmitter');
require('../node_modules/phaser/src/gameobjects/GameObjectCreator');
require('../node_modules/phaser/src/gameobjects/GameObjectFactory');
require('../node_modules/phaser/src/gameobjects/UpdateList');
require('../node_modules/phaser/src/gameobjects/container/ContainerFactory');
require('../node_modules/phaser/src/gameobjects/graphics/GraphicsCreator');
require('../node_modules/phaser/src/gameobjects/graphics/GraphicsFactory');
require('../node_modules/phaser/src/gameobjects/image/ImageFactory');
require('../node_modules/phaser/src/gameobjects/mesh2d/Mesh2DFactory');
require('../node_modules/phaser/src/gameobjects/shape/ellipse/EllipseFactory');
require('../node_modules/phaser/src/gameobjects/text/TextFactory');
require('../node_modules/phaser/src/gameobjects/tilesprite/TileSpriteFactory');
require('../node_modules/phaser/src/loader/filetypes/BinaryFile');
require('../node_modules/phaser/src/loader/filetypes/SpriteSheetFile');
require('../node_modules/phaser/src/data/DataManagerPlugin');
require('../node_modules/phaser/src/time/Clock');
require('../node_modules/phaser/src/tweens/TweenManager');

const Phaser = {
  BlendModes: require('../node_modules/phaser/src/renderer/BlendModes'),
  Cameras: {
    Scene2D: {
      Camera: require('../node_modules/phaser/src/cameras/2d/Camera'),
      CameraManager: require('../node_modules/phaser/src/cameras/2d/CameraManager'),
    },
  },
  Core: {
    Events: require('../node_modules/phaser/src/core/events'),
    TimeStep: require('../node_modules/phaser/src/core/TimeStep'),
  },
  Filters: { Controller: require('../node_modules/phaser/src/filters/Controller') },
  Game: require('../node_modules/phaser/src/core/Game'),
  GameObjects: {
    Events: require('../node_modules/phaser/src/gameobjects/events'),
    Container: require('../node_modules/phaser/src/gameobjects/container/Container'),
    DisplayList: require('../node_modules/phaser/src/gameobjects/DisplayList'),
    Ellipse: require('../node_modules/phaser/src/gameobjects/shape/ellipse/Ellipse'),
    GameObject: require('../node_modules/phaser/src/gameobjects/GameObject'),
    Graphics: require('../node_modules/phaser/src/gameobjects/graphics/Graphics'),
    Image: require('../node_modules/phaser/src/gameobjects/image/Image'),
    Mesh2D: require('../node_modules/phaser/src/gameobjects/mesh2d/Mesh2D'),
    RenderTexture: require('../node_modules/phaser/src/gameobjects/rendertexture/RenderTexture'),
    Text: require('../node_modules/phaser/src/gameobjects/text/Text'),
    TileSprite: require('../node_modules/phaser/src/gameobjects/tilesprite/TileSprite'),
  },
  Geom: { Rectangle: require('../node_modules/phaser/src/geom/rectangle/Rectangle') },
  Input: require('../node_modules/phaser/src/input'),
  Loader: {
    ...require('../node_modules/phaser/src/loader/const'),
    Events: require('../node_modules/phaser/src/loader/events'),
    File: require('../node_modules/phaser/src/loader/File'),
    FileTypes: { ImageFile: require('../node_modules/phaser/src/loader/filetypes/ImageFile') },
    GetURL: require('../node_modules/phaser/src/loader/GetURL'),
    LoaderPlugin: require('../node_modules/phaser/src/loader/LoaderPlugin'),
  },
  Math: {
    Clamp: require('../node_modules/phaser/src/math/Clamp'),
    Vector2: require('../node_modules/phaser/src/math/Vector2'),
  },
  Renderer: {
    Events: require('../node_modules/phaser/src/renderer/events'),
    WebGL: require('../node_modules/phaser/src/renderer/webgl'),
  },
  Scale: require('../node_modules/phaser/src/scale'),
  Scene: require('../node_modules/phaser/src/scene/Scene'),
  Scenes: require('../node_modules/phaser/src/scene'),
  Textures: require('../node_modules/phaser/src/textures'),
  TintModes: require('../node_modules/phaser/src/renderer/TintModes'),
};

module.exports = Extend(false, Phaser, CONST);
