# SO101 Remote

[打开手机遥控器](https://yangdi-cv.github.io/so101-remote/)

面向触屏的白色 SO101 六关节遥控界面。打开时自动查找同一局域网中名为 so101-white.local 的 Jetson。允许浏览器访问本地网络后，点击「白臂 · 配对」，输入设备密码即可查看真实关节。配对不启用扭矩。未配对时为本地模拟。无需安装 App，真机优先使用支持本地网络访问权限的新版 Chrome。iPhone 和 iPad 点击「本地配对」后会在当前标签页打开 Jetson 的 HTTP 页面，确认设备在线后显示密码框。其他浏览器直连失败时也可使用此入口。需要同一局域网支持 mDNS 和设备互访。

- 左摇杆控制底座和大臂，右摇杆控制腕俯仰和小臂。上方按钮控制腕旋转和夹爪。
- 拖动模型旋转，双指缩放。底部显示关节值和速度比例。模拟姿态和限位仅供交互预览，不做碰撞验证。
- 本地测试可在仓库根目录运行 `python3 -m http.server 8197 --bind 127.0.0.1 --directory docs`。浏览器访问 http://127.0.0.1:8197/ 。
- 实机后端仅运行于 Jetson。密码在 Jetson 校验，未存入此仓库。局域网使用未加密 WebSocket，仅在可信的隔离网络使用。真机每次控制一个关节。软件停止不能替代物理断电。

## Credits

The SO-101 URDF and STL assets originate from [TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) via the local SO101 project. See [model license](docs/model/LICENSE) and [revision](docs/model/upstream-revision.txt). The renderer adapts the project's dual-arm viewer for one arm. [Three.js](https://threejs.org/) and its loaders are distributed under the [MIT license](docs/vendor/LICENSE).
