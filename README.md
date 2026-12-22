# SO101 Remote

[打开手机遥控器模拟版](https://yangdi-cv.github.io/so101-remote/)

面向触屏的白色 SO101 六关节遥控界面。GitHub Pages 仅提供浏览器本地模拟。无需安装 App，建议使用支持 WebGL 2 和 import maps 的新版 Safari 或 Chrome，横屏双手操作。

- 左摇杆控制底座和大臂，右摇杆控制腕俯仰和小臂。上方按钮控制腕旋转和夹爪。
- 拖动模型旋转，双指缩放。底部显示关节值和速度比例。模拟姿态和限位仅供交互预览，不做碰撞验证。
- 本地测试可在仓库根目录运行 `python3 -m http.server 8197 --bind 127.0.0.1 --directory docs`。浏览器访问 http://127.0.0.1:8197/ 。
- 实机服务仅在单独配置的 Jetson 局域网中运行。公开站点没有配对凭据和控制 API。软件停止不能替代物理断电。

## Credits

The SO-101 URDF and STL assets originate from [TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) via the local SO101 project. See [model license](docs/model/LICENSE) and [revision](docs/model/upstream-revision.txt). The renderer adapts the project's dual-arm viewer for one arm. [Three.js](https://threejs.org/) and its loaders are distributed under the [MIT license](docs/vendor/LICENSE).
