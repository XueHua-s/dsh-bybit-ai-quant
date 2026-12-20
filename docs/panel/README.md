# Bybit panel · 面板操作

These screenshots come from the compiled client with synthetic data in a DSH-sized browser slot. They show display behavior only. All requests were intercepted locally. The account, prices and permissions are fixtures.

以下截图使用编译后的客户端和离线测试数据。所有请求均在浏览器内拦截，账户、行情、权限和时间都用于演示。

![中文行情与 K 线面板](market-zh.png)

## 操作

- 在顶部选择分区。窄栏通过「跳转到面板」选择。切换后焦点会进入目标分区，底部可返回顶部。
- 输入交易对并按 Enter 或点击「切换」。Esc 恢复当前交易对。修改未提交时，报价旁的交易对仍代表实际图表。市场和周期按钮支持方向键。
- 移动指针、轻触或聚焦 K 线图后按方向键查看开高低收。Home 和 End 跳到首尾，Esc 返回最新。点 MA20、MA50 可单独显示或隐藏均线。数据不足时相应按钮禁用。
- 宽表格单独横向滚动。先用 Tab 进入表格区域，再用方向键浏览。缺少标记价时，模拟账本会标注估算依据。
- 右上角刷新用于行情快照。账户账簿、风控和系统状态分别读取，失败时在对应分区重试。行情来源、账户环境和交易权限分开显示。任何图表操作都不会提交交易或更改授权。

![English market chart in the dark theme](market-en.png)

## Controls

- Use the section shortcuts or **Jump to section** in a narrow slot. Focus moves to the selected section. The footer returns to the top.
- Confirm a symbol with Enter or **Apply**. Escape restores the active symbol. The quote label identifies the current chart while editing. Use the arrow keys within the market and interval controls.
- Hover, tap or focus the chart and press the arrow keys to inspect candles. Home and End select the endpoints. Escape returns to the latest candle. Toggle either moving average independently once there are enough bars.
- Tab into wide tables and scroll horizontally with the arrow keys. Paper balances identify estimates when marks are missing.
- Refresh the chart snapshot in the header. Account, risk and runtime reads have their own controls. Chart settings never change execution permissions or submit an order.

For the browser test and a reproducible screenshot command, see [Contributing](../../CONTRIBUTING.md).
