# RunBeat — 170→180 步頻訓練電音機

專為跑者從 **170 步頻平滑推進到 180 黃金步頻** 打造的純網頁步頻訓練工具與 `.wav` 離線音檔產生器，零廣告、免外掛、支援 iPhone PWA 與鎖定螢幕播放。

## 核心功能
1. **🎯 定速步頻模式（140 ～ 195 BPM）**：
   - 一鍵切換 `170 / 172 / 175 / 178 / 180 / 185 BPM` 進階階梯，附每階練跑提醒。
   - 即時左右腳脈動視覺指示（`LEFT / RIGHT`）＋螢幕防休眠（Wake Lock）。
2. **📈 5 套漸進／長跑課表 ＋ 完整自訂編輯器**：
   - **可自訂起始基準步頻（150 ～ 185 BPM）**：一鍵切換 `160 / 165 / 170 / 175` 起跑，所有範本自動依起始步頻換算階梯。
   - 內建 **第 1～2 週 / 第 3～4 週 / 第 5～6 週 / 第 7 週+** 以及 **🏃 長跑／復跑鎖頻（預設 40 分鐘）** 5 套範本。
   - **自訂各段時間與步頻**：每一階段皆可自由修改名稱、步頻（140–195）與時長（**單段最長 60 分鐘**，支援 `+5 分` 快調與新增／刪除階段），並自動記憶於瀏覽器。
   - 換段前自動播放 **3-2-1 倒數提示音＋升／降頻提示和弦**，不用低頭看手機；長課表（> 25 分鐘）匯出 WAV 自動啟用低記憶體分段串流模式。
3. **三種音樂來源 ＋ 步頻導引音（Tick）＋ 3:2 節律呼吸**：
   - **🎹 內建合成（5 種 32 小節四段式曲風）**：⚡ 霓虹電音（Synthwave）／ ☀️ 陽光節拍（House）／ 🔥 疾速 DnB ／ 🎸 熱血搖滾（J-Rock）／ 🥁 純鼓節拍。
   - **🎵 真實樂曲（內建 8 首・支援多首複選輪播）**：
     - **電音／搖滾（CC BY 4.0）**：`Exhilarate` (170) / `Blown Away` (170) / `Boogie Party` (178) / `Captain Scurvy` (180)
     - **疾速古典（公眾領域 / CC BY-SA）**：莫札特《費加洛婚禮序曲》、韋瓦第《四季・夏〈暴風雨急板〉》、莫札特《土耳其進行曲》、羅西尼《威廉泰爾序曲・終曲》
     - 一鍵全選「電音搖滾 4 首 / 疾速古典 4 首 / 全部 8 首輪播」或自由複選排序，40 分鐘長課表自動依序接歌不單調；支援**對拍變速**或**原速原調（×1.00）**並同步寫入立體聲 `.WAV`。
   - **📂 自訂多首 MP3 / M4A / WAV 輪播匯入**：支援一次多選或連續追加多首自己的歌，每首自動偵測原曲 BPM（附 `÷2 / ×2 / ±1 / 點擊測速 Tap` 微調），即時鎖定目標步頻並疊加左右腳 Tick 與 3:2 呼吸匯出鎖屏 `.WAV`。
   - **🔔 左右腳立體聲導引音（Tick）**：左腳清脆高音「喀」偏左耳（`1,046 Hz`）、右腳厚實低音「咚」偏右耳（`523 Hz`，相差整整一個八度，雙耳定位極明顯、單耳也能輕鬆分辨）。
   - **🔊 獨立雙音量混音＋古典自動響度增壓**：音樂與導引音獨立調整（最高 150%），真實音檔自動偵測 RMS 響度並透過溫和壓縮器拉抬小聲樂段，戶外跑步古典樂一樣飽滿響亮。
   - **🌬️ 3:2 節律呼吸（吸 3 步・呼 2 步）**：每 5 步交替左右腳起呼，附即時 5 格視覺節奏條與柔和氣流＋雙音提示（同步寫入立體聲 `.WAV` 音檔）。
4. **💾 高速匯出立體聲 `.WAV` 音檔（iPhone 鎖屏必備）**：
   - 採用 **256 拍（32 小節，約 90 秒四段式主歌→升溫→副歌高潮→橋段銜接）** 母帶無縫拼接，以及真實音檔立體聲極速重取樣技術，保留完整交響樂立體聲場與左右耳步頻定位，幾秒內即可匯出：
     - **定速無縫循環立體聲 WAV**（1.5 分鐘完整循環約 8 MB，或完整真實樂曲一輪，開單曲循環無限跑）
     - **完整漸進課表立體聲 WAV**（含自動變速與換段提示音）
   - 匯出後可存進 iPhone「檔案」App 或直接用頁面內建 `<audio>` 播放器**鎖定螢幕播放**。

## 發布到 GitHub Pages（獨立專案）
1. 在 GitHub 建立新的 Public Repository，名稱取為 **`run-beat`**。
2. 上傳本資料夾內全部檔案與 **`tracks/`** 資料夾（`index.html`, `style.css`, `audio.js`, `app.js`, `manifest.webmanifest`, `icon.svg`, `README.md`, `tracks/*.mp3`）。
3. 到 `Settings → Pages`，將 Branch 選為 `main`、資料夾 `/ (root)` 並儲存。
4. 取得 `https://trwag14159265.github.io/run-beat/` 後，在 iPhone Safari 開啟並「加入主畫面」即可使用！

## 內建真實樂曲授權標示
- **Exhilarate**, **Blown Away**, **Boogie Party**, **Captain Scurvy** — Kevin MacLeod ([incompetech.com](https://incompetech.com/))｜[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **莫札特《費加洛婚禮序曲》** — Czech National Symphony Orchestra ([Musopen](https://musopen.org/) / Internet Archive)｜Public Domain (PDM 1.0)
- **韋瓦第《四季・夏》急板** — John Harrison & Wichita State University Chamber Players (Internet Archive)｜[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- **莫札特《土耳其進行曲》** — Public Domain Piano Recording (Internet Archive)｜Public Domain (PDM 1.0)
- **羅西尼《威廉泰爾序曲》終曲** — U.S. Marine Band (2000, Wikimedia Commons)｜Public Domain (U.S. Federal Government Work)
