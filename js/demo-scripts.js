// js/demo-scripts.js
// 全部 4 個單元的「虛擬老師逐步語音示範腳本」：配合滑鼠平滑移動、鎖點展示、逐字打字與繁體中文口播

(function (global) {
  'use strict';

  const { round2 } = global.CadMath;

  function getYHoleCoords(variantY) {
    if (variantY === 4) {
      return [
        { x: 0, y: 75, deg: '12點鐘方向' },
        { x: 25, y: 50, deg: '3點鐘方向' },
        { x: 0, y: 25, deg: '6點鐘方向' },
        { x: -25, y: 50, deg: '9點鐘方向' }
      ];
    }
    return [90, 210, 330].map((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const names = ['上方12點鐘', '左下方', '右下方'];
      return { x: round2(25 * Math.cos(rad)), y: round2(50 + 25 * Math.sin(rad)), deg: names[idx] };
    });
  }

  const SCRIPTS = {
    // ================= 單元 0-0 ~ 0-3：前置作業（作者：陳添財 老師，完整仿真視窗逐步操作演示） =================
    u00_s1: () => [
      { act: 'openDialog', dialog: 'right_click_setup', opts: { view: 'context' }, text: '歡迎來到陳添財老師的 AutoCAD 前置作業！第一步教你設定滑鼠右鍵 Enter，在黑色繪圖區按右鍵會跳出快顯功能表！' },
      { act: 'clickDom', selector: '#dlg-ctx-options', text: '把滑鼠移到選單最下面，點選「選項(O)...」打開系統選項視窗！' },
      { act: 'clickDom', selector: '#dlg-tab-userpref', text: '在選項視窗上方，點選「使用者偏好」這個分頁！' },
      { act: 'clickDom', selector: '#dlg-btn-rc-custom', text: '接著點選左邊的「右鍵自訂(I)...」按鈕！' },
      { act: 'checkDom', selector: '#dlg-rc-timesensitive', checked: true, text: '勾選最上面的「打開對時間敏感的滑鼠右鍵功能」，持續時間保持 250 毫秒！' },
      { act: 'clickDom', selector: '#dlg-rc-apply', text: '點下方「套用並關閉」回到選項視窗！' },
      { act: 'clickDom', selector: '#dlg-opt-ok', text: '最後按「確定」！以後快按右鍵就能直接當 Enter 重複指令囉！' }
    ],
    u00_s2: () => [
      { act: 'say', text: '接著熟記左下角 F7 格線、F8 正交、F3 物件鎖點，並練習最常用的精簡指令 L 畫直線！' },
      { act: 'typeCmd', value: 'L', text: '在下方指令列輸入 L 按 Enter 啟動直線。' },
      { act: 'clickCanvas', x: 0, y: 0, text: '點一下原點 0,0 當作起點。' },
      { act: 'clickCanvas', x: 80, y: 0, text: '往右點在 80,0，長 80 毫米的直線就畫好了！' },
      { act: 'cancel', text: '記住按 ESC 可以隨時取消或結束指令！' }
    ],
    u00_s3: () => [
      { act: 'typeCmd', value: 'REC', text: '練習必背精簡指令 REC 畫矩形，輸入 REC 按 Enter。' },
      { act: 'typeCmd', value: '0,15', text: '輸入左下角 0,15 按 Enter。' },
      { act: 'typeCmd', value: '@80,45', text: '輸入相對寬高小老鼠 80,45 按 Enter！' },
      { act: 'typeCmd', value: 'C', text: '接著輸入 C 按 Enter 啟動畫圓。' },
      { act: 'typeCmd', value: '40,37.5', text: '輸入圓心 40 逗號 37.5 按 Enter。' },
      { act: 'typeCmd', value: '12', text: '輸入半徑 12 按 Enter，REC 加 C 練習完成！' }
    ],
    u00_s4: () => [
      { act: 'typeCmd', value: 'savetime', text: '防止當機一定要設自動儲存！在下方輸入 savetime 按 Enter。' },
      { act: 'typeCmd', value: '5', text: '輸入 5 按 Enter，每 5 分鐘自動幫你備份一次圖檔！' }
    ],
    u01_s1: () => [
      { act: 'typeCmd', value: '-lt', text: '依陳添財老師講義第 7 頁，先在指令列輸入 -lt 開啟建立線型檔視窗！' },
      { act: 'typeDom', selector: '#dlg-lt-filename', value: 'cns', text: '在檔案名稱欄位輸入 cns，建立包含 5 條 CNS 標準線型的 cns.lin 檔！' },
      { act: 'clickDom', selector: '#dlg-lt-create-save', text: '按下儲存並自動開啟「線型管理員 (lt)」！' },
      { act: 'clickDom', selector: '#dlg-lt-btn-load', text: '在線型管理員裡點「載入(L)...」按鈕。' },
      { act: 'clickDom', selector: '#dlg-lt-btn-file', text: '點「檔案(F)...」從 Support 資料夾選取我們剛建好的 cns.lin！' },
      { act: 'clickDom', selector: '#dlg-lt-select-all', text: '按住 Shift 把 cen10、cen20、cen4、chain、hid 五條線型全部選起來！' },
      { act: 'clickDom', selector: '#dlg-lt-load-ok', text: '按「確定」載入線型！' },
      { act: 'clickDom', selector: '#dlg-lt-ok', text: '最後再按一次「確定」，五條 CNS 標準線型就全部載入完成啦！' }
    ],
    u01_s2: () => [
      { act: 'typeCmd', value: 'la', text: '輸入 la 按 Enter，打開「圖層性質管理員」！' },
      { act: 'clickDom', selector: '#dlg-la-set0', text: '第一步先把預設 0 層的線粗從 0.25 改成粗實線 0.50 毫米！' },
      { act: 'typeDom', selector: '#dlg-la-name', value: 'bod', text: '示範新建第一個圖層：圖框層 bod！' },
      { act: 'selectDom', selector: '#dlg-la-color', value: '5 (藍)', text: '顏色選 5 號藍色。' },
      { act: 'selectDom', selector: '#dlg-la-weight', value: '0.70', text: '線粗選最粗的 0.70 毫米。' },
      { act: 'clickDom', selector: '#dlg-la-add', text: '點「＋ 新增圖層」加入清單！' },
      { act: 'typeDom', selector: '#dlg-la-name', value: 'cen', text: '再示範新增中心線圖層 cen！' },
      { act: 'selectDom', selector: '#dlg-la-color', value: '2 (黃)', text: '顏色選 2 號黃色。' },
      { act: 'selectDom', selector: '#dlg-la-ltype', value: 'cen20', text: '線型選剛剛載入的 cen20！' },
      { act: 'selectDom', selector: '#dlg-la-weight', value: '0.18', text: '中心線線粗選細線 0.18 毫米。' },
      { act: 'clickDom', selector: '#dlg-la-add', text: '點「＋ 新增圖層」！' },
      { act: 'clickDom', selector: '#dlg-la-fill-rest', text: '接著用相同方法補齊 ch、chain、dim、hat、hid、txt，總共 9 大標準圖層全數到位！' },
      { act: 'clickDom', selector: '#dlg-la-ok', text: '點「套用並關閉」，畫布上立刻顯示 9 大圖層線粗對照表！' }
    ],
    u01_s3: () => [
      { act: 'typeCmd', value: 'st', text: '輸入 st 按 Enter，打開「文字型式」對話框！' },
      { act: 'clickDom', selector: '#dlg-st-new', text: '點「新建(N)...」建立專屬 CNS 的工程文字型式！' },
      { act: 'typeDom', selector: '#dlg-st-newname', value: 'cns', text: '名稱輸入 cns！' },
      { act: 'clickDom', selector: '#dlg-st-new-ok', text: '按確定建立 cns 型式。' },
      { act: 'selectDom', selector: '#dlg-st-shx', value: 'isocp3.shx', text: 'SHX 字體下拉選單選取工程標準字 isocp3.shx！' },
      { act: 'checkDom', selector: '#dlg-st-usebig', checked: true, text: '一定要勾選「使用大字體(U)」，中文字才不會變問號亂碼！' },
      { act: 'selectDom', selector: '#dlg-st-bigfont', value: 'chineset.shx', text: '大字體選取繁體中文 chineset.shx！' },
      { act: 'typeDom', selector: '#dlg-st-width', value: '0.75', text: '寬度係數改成 0.75，看右下角預覽文字變得修長又整齊！' },
      { act: 'clickDom', selector: '#dlg-st-apply', text: '按「套用(A)」儲存設定。' },
      { act: 'clickDom', selector: '#dlg-st-close', text: '按「關閉(C)」，cns 字型就完成囉！' }
    ],
    u01_s4: () => [
      { act: 'typeCmd', value: 'dimstyle', text: '輸入 dimstyle 按 Enter，開啟「標註型式管理員」！' },
      { act: 'clickDom', selector: '#dlg-dim-new', text: '點「新建(N)...」以 ISO-25 為基底建立 cns 標註型式。' },
      { act: 'typeDom', selector: '#dlg-dim-newname', value: 'cns', text: '新型式名稱輸入 cns。' },
      { act: 'clickDom', selector: '#dlg-dim-continue', text: '按「繼續(C)」進入詳細設定視窗！' },
      { act: 'typeDom', selector: '#dlg-d-baseline', value: '8', text: '第一頁【線】：基準線間距改為 8。' },
      { act: 'typeDom', selector: '#dlg-d-extbeyond', value: '2', text: '延伸至標註線外改為 2。' },
      { act: 'typeDom', selector: '#dlg-d-extorigin', value: '1', text: '自原點偏移改為 1。' },
      { act: 'clickDom', selector: '#dlg-dtab-arrows', text: '點上方切換到第二頁【符號與箭頭】！' },
      { act: 'typeDom', selector: '#dlg-d-arrowsize', value: '3', text: '箭頭大小改為 3。' },
      { act: 'selectDom', selector: '#dlg-d-centermark', value: '無', text: '中心點標記改選「無」。' },
      { act: 'typeDom', selector: '#dlg-d-breaksize', value: '8', text: '標註切斷大小改為 8。' },
      { act: 'typeDom', selector: '#dlg-d-jogangle', value: '90', text: '半徑轉折角度改為 90。' },
      { act: 'typeDom', selector: '#dlg-d-jogfactor', value: '3', text: '線性轉折係數改為 3。' },
      { act: 'clickDom', selector: '#dlg-dtab-text', text: '切換到第三頁【文字】！' },
      { act: 'selectDom', selector: '#dlg-d-tstyle', value: 'cns', text: '文字型式改選剛才建好的 cns！' },
      { act: 'selectDom', selector: '#dlg-d-tcolor', value: '洋紅', text: '文字顏色選「洋紅」。' },
      { act: 'typeDom', selector: '#dlg-d-theight', value: '3', text: '文字高度改為 3。' },
      { act: 'typeDom', selector: '#dlg-d-toffset', value: '1', text: '自標註線偏移改為 1。' },
      { act: 'selectDom', selector: '#dlg-d-talign', value: '對齊標註線', text: '文字對齊選「對齊標註線」。' },
      { act: 'clickDom', selector: '#dlg-dtab-units', text: '切換到【主要單位】分頁！' },
      { act: 'selectDom', selector: '#dlg-d-prec', value: '0.00', text: '線性精確度設為 0.00。' },
      { act: 'selectDom', selector: '#dlg-d-decsep', value: '.', text: '小數分隔符號一定要從逗點改成小數點「.」！' },
      { act: 'selectDom', selector: '#dlg-d-angprec', value: '0.00', text: '角度精確度也設 0.00。' },
      { act: 'checkDom', selector: '#dlg-d-angzero', checked: true, text: '勾選角度結尾零抑制，按「確定」完成主型式！' },
      { act: 'clickDom', selector: '#dlg-d-subok', text: '主型式 cns 儲存成功！' },
      { act: 'clickDom', selector: '#dlg-dim-new', text: '再點一次「新建(N)...」，專門幫圓的直徑建一個子型式！' },
      { act: 'selectDom', selector: '#dlg-dim-usedfor', value: 'diameter', text: '「用於」改成「直徑標註」！' },
      { act: 'clickDom', selector: '#dlg-dim-continue', text: '按「繼續(C)」進入【填入】分頁。' },
      { act: 'selectDom', selector: '#dlg-d-fitopt', value: '文字與箭頭', text: '選擇「文字與箭頭」。' },
      { act: 'checkDom', selector: '#dlg-d-drawline', checked: true, text: '勾選「在延伸線之間繪製標註線」，按確定！' },
      { act: 'clickDom', selector: '#dlg-d-subok', text: '直徑子型式完成！' },
      { act: 'clickDom', selector: '#dlg-dim-setcur', text: '按「設為目前的(U)」啟用 cns 標註型式！' },
      { act: 'clickDom', selector: '#dlg-dim-close', text: '按「關閉(C)」回到畫布！' },
      { act: 'typeCmd', value: 'dimfit', text: '最後別忘記關鍵系統變數！在指令列輸入 dimfit 按 Enter。' },
      { act: 'typeCmd', value: '2', text: '輸入 2 按 Enter，標註型式就 100% 符合陳添財老師標準了！' }
    ],
    u01_s5: () => [
      { act: 'typeCmd', value: 'units', text: '輸入 units 按 Enter，打開「圖面單位」視窗！' },
      { act: 'selectDom', selector: '#dlg-u-lenprec', value: '0.00', text: '長度精確度改為 0.00。' },
      { act: 'selectDom', selector: '#dlg-u-angprec', value: '0.00', text: '角度精確度改為 0.00。' },
      { act: 'selectDom', selector: '#dlg-u-scale', value: '公釐', text: '插入比例單位選「公釐」！' },
      { act: 'clickDom', selector: '#dlg-u-ok', text: '按確定，緊接著開啟「選項 (OPTIONS)」視窗！' },
      { act: 'typeDom', selector: '#dlg-o-savepath', value: 'D:\\', text: '【檔案】分頁：自動儲存位置改成 D 槽 D:\\！' },
      { act: 'clickDom', selector: '#dlg-otab-display', text: '點上方切換到【顯示】分頁！' },
      { act: 'typeDom', selector: '#dlg-o-smooth', value: '2000', text: '弧與圓平滑度改成 2000，畫圓才不會變成多邊形！' },
      { act: 'clickDom', selector: '#dlg-otab-opensave', text: '切換到【開啟與儲存】分頁！' },
      { act: 'checkDom', selector: '#dlg-o-autosave', checked: true, text: '勾選「自動儲存(A)」。' },
      { act: 'typeDom', selector: '#dlg-o-savetime', value: '5', text: '間隔時間改為 5 分鐘！' },
      { act: 'clickDom', selector: '#dlg-o-ok', text: '按「確定」，整個單元 0-1 CNS 繪圖環境設定全部完成！' }
    ],
    u02_s1: () => [
      { act: 'typeCmd', value: 'limits', text: '第一步設定 A3 圖面範圍！輸入 limits 按 Enter。' },
      { act: 'typeCmd', value: '0,0', text: '左下角輸入 0,0 按 Enter。' },
      { act: 'typeCmd', value: '420,297', text: '右上角輸入 A3 尺寸 420 逗號 297 按 Enter，紙張虛線邊界立刻出現！' }
    ],
    u02_s2: () => [
      { act: 'clickTool', cmd: 'RECTANG', text: '點「矩形」準備在 bod 圖層畫 A3 裝訂邊圖框。' },
      { act: 'typeCmd', value: '25,10', text: '左下角輸入 25,10 按 Enter，幫左邊留出 25 毫米裝訂邊！' },
      { act: 'typeCmd', value: '410,287', text: '右上角輸入 410,287 按 Enter，上右下各留 10 毫米，藍色粗圖框就畫好了！' }
    ],
    u02_s3: () => [
      { act: 'typeCmd', value: 'x', text: '先輸入 x 按 Enter 分解圖框，才能單獨偏移下邊和右邊！' },
      { act: 'clickTool', cmd: 'OFFSET', text: '點「偏移」按鈕，畫標題欄高度 24。' },
      { act: 'typeCmd', value: '24', text: '輸入 24 按 Enter。' },
      { act: 'clickCanvas', x: 340, y: 10, text: '點一下圖框下邊界線。' },
      { act: 'clickCanvas', x: 340, y: 60, text: '往上方點一下得到 y 等於 34。' },
      { act: 'clickTool', cmd: 'OFFSET', text: '再點一次「偏移」，畫標題欄寬度 140。' },
      { act: 'typeCmd', value: '140', text: '輸入 140 按 Enter。' },
      { act: 'clickCanvas', x: 410, y: 120, text: '點圖框右邊界線。' },
      { act: 'clickCanvas', x: 300, y: 120, text: '往左側點一下，標題欄外框完成並自動放大！' }
    ],
    u02_s4: () => [
      { act: 'clickTool', cmd: 'OFFSET', text: '點「偏移」開始切標題欄三列，每列高度 8 毫米！' },
      { act: 'typeCmd', value: '8', text: '輸入 8 按 Enter。' },
      { act: 'clickCanvas', x: 340, y: 34, text: '點上外框往下偏第一次得到 y 等於 26。' },
      { act: 'clickCanvas', x: 340, y: 20, text: '第一條內水平線完成！' },
      { act: 'completeRest', text: '接著同樣往下一格再偏 8，並由左往右依序偏移 45、15、20、20 畫完 5 個欄位！' }
    ],
    u02_s5: () => [
      { act: 'typeCmd', value: 't', text: '依講義 p26，切到 ch 層並輸入 t 開啟「多行文字編輯器」！' },
      { act: 'selectDom', selector: '#dlg-mt-style', value: 'cns', text: '文字型式下拉選單選取 cns！' },
      { act: 'typeDom', selector: '#dlg-mt-height', value: '5', text: '標題欄文字高度輸入 5！' },
      { act: 'selectDom', selector: '#dlg-mt-justify', value: 'MC', text: '對正方式改選「正中 (MC)」！' },
      { act: 'clickDom', selector: '#dlg-mt-center', text: '點一下「☰ 置中對齊」！' },
      { act: 'typeDom', selector: '#dlg-mt-text', value: 'B. 電腦畫', text: '在第一格輸入「B. 電腦畫」！' },
      { act: 'clickDom', selector: '#dlg-mt-ok', text: '按關閉文字編輯器，同時把左下格修剪合併、設好 0 層粗線與 dim 層細線，標準標題欄就完成囉！' }
    ],
    u03_s1: () => [
      { act: 'typeCmd', value: 'saveas', text: '輸入 saveas 按 Enter，開啟「圖面另存成」視窗！' },
      { act: 'selectDom', selector: '#dlg-sa-folder', value: 'D:\\671738', text: '儲存位置一定要切到 D 槽以准考證號碼命名的資料夾 D:\\671738！' },
      { act: 'selectDom', selector: '#dlg-sa-filetype', value: 'dwg', text: '檔案類型選 AutoCAD 圖面 (*.dwg)，千萬不要選成樣版 *.dwt！' },
      { act: 'typeDom', selector: '#dlg-sa-filename', value: 'cns', text: '檔案名稱輸入 cns！' },
      { act: 'clickDom', selector: '#dlg-sa-save', text: '點「儲存(S)」，乾淨的基準圖稿母版 cns.dwg 就建好囉！' }
    ],
    u03_s2: () => [
      { act: 'typeCmd', value: 'saveas', text: '畫第一張圖前，從 cns.dwg 按另存新檔！輸入 saveas 開啟視窗。' },
      { act: 'selectDom', selector: '#dlg-sa-folder', value: 'D:\\671738', text: '一樣存進 D:\\671738 資料夾（看列表裡有剛剛的 cns.dwg）！' },
      { act: 'selectDom', selector: '#dlg-sa-filetype', value: 'dwg', text: '確認檔案類型是 *.dwg！' },
      { act: 'typeDom', selector: '#dlg-sa-filename', value: '671738-1', text: '檔名輸入准考證號碼減 1，例如 671738-1！' },
      { act: 'clickDom', selector: '#dlg-sa-save', text: '點「儲存(S)」，就能安心開始畫第 1 張考題，畫完記得 Ctrl+S！' }
    ],
    u03_s3: () => [
      { act: 'typeCmd', value: 'saveas', text: '畫第二張圖時先重開乾淨的 cns.dwg，再點另存新檔！' },
      { act: 'selectDom', selector: '#dlg-sa-folder', value: 'D:\\671738', text: '選擇 D:\\671738 准考證資料夾。' },
      { act: 'selectDom', selector: '#dlg-sa-filetype', value: 'dwg', text: '確認檔案類型為 *.dwg！' },
      { act: 'typeDom', selector: '#dlg-sa-filename', value: '671738-2', text: '檔名輸入 671738-2！' },
      { act: 'clickDom', selector: '#dlg-sa-save', text: '點「儲存(S)」！恭喜你完成陳添財老師全部前置作業流程！' }
    ],

    // ================= 單元 0：高一零基礎熱身 =================
    b1: () => [
      { act: 'clickTool', cmd: 'LINE', text: '第一步，我們把滑鼠移到上方工具列，點一下「直線」按鈕。' },
      { act: 'clickCanvas', x: 0, y: 0, text: '接著移到畫布上的原點 0,0，點一下當作起點。' },
      { act: 'clickCanvas', x: 100, y: 0, text: '把滑鼠往右拉，點在 100,0 的位置，就能畫出一條剛好 100 毫米的水平直線！' },
      { act: 'cancel', text: '畫完後按 ESC 結束直線指令。' }
    ],
    b2: () => [
      { act: 'clickTool', cmd: 'LINE', text: '先點一下「直線」工具。' },
      { act: 'clickCanvas', x: 100, y: 0, text: '把滑鼠靠近剛才線段的右邊尾端，看到綠色方框「端點」亮起來再點下去！' },
      { act: 'clickCanvas', x: 100, y: 60, text: '接著往上移動，點在上方 100,60，就精準接出 60 毫米的垂直線了！' },
      { act: 'cancel', text: '按 ESC 結束繪製。' }
    ],
    b3: () => [
      { act: 'clickTool', cmd: 'AMCENTLINE', text: '點上方紅色的「中心線」按鈕，AutoCAD Mechanical 會自動幫你切到 AM_7 紅色點劃線圖層喔！' },
      { act: 'clickCanvas', x: 0, y: 30, text: '先點左邊起點 0,30。' },
      { act: 'clickCanvas', x: 110, y: 30, text: '再點右邊終點 110,30，一條標準的紅色中心線就完成囉！' }
    ],
    b4: () => [
      { act: 'clickTool', cmd: 'CIRCLE', text: '第一步，先點工具列的「圓」按鈕。' },
      { act: 'clickCanvas', x: 100, y: 30, text: '把滑鼠移到中心線和右邊垂直線交叉的地方，等綠色叉叉「交點」鎖點亮起來，點一下當圓心。' },
      { act: 'typeCmd', value: '10', text: '注意喔！直徑 20 的圓，半徑是一半，所以在下方指令列輸入 10，按下 Enter，圓就畫好啦！' }
    ],
    b5: () => [
      { act: 'clickTool', cmd: 'FILLET', text: '先練倒圓角！點上方「圓角」按鈕。' },
      { act: 'typeCmd', value: 'R', text: '在下方輸入 R 按 Enter，告訴電腦我們要設定半徑。' },
      { act: 'typeCmd', value: '10', text: '輸入 10 按 Enter，把圓角半徑設成 R10。' },
      { act: 'clickCanvas', x: 50, y: 0, text: '接著點一下底部的水平線。' },
      { act: 'clickCanvas', x: 100, y: 20, text: '再點一下右邊的垂直線，看！右下角馬上變成平滑的 R10 圓角了！' },
      { act: 'clickTool', cmd: 'OFFSET', text: '接著練偏移！點一下「偏移」按鈕。' },
      { act: 'typeCmd', value: '15', text: '在下方輸入偏移距離 15，按 Enter。' },
      { act: 'clickCanvas', x: 40, y: 0, text: '點選底部的水平線當作基準。' },
      { act: 'clickCanvas', x: 40, y: 20, text: '往這條線的上方點一下，就複製出一條相距 15 毫米的平行線！' }
    ],

    // ================= 單元 1：113301-1 俯視圖 =================
    p1_s1: () => [
      { act: 'clickTool', cmd: 'AMCENTLINE', text: '畫任何對稱零件第一步都是畫中心線！點紅色的「中心線」按鈕。' },
      { act: 'clickCanvas', x: -78, y: 0, text: '先畫水平中心線，點左邊起點負 78, 0。' },
      { act: 'clickCanvas', x: 78, y: 0, text: '拉到右邊正 78, 0 點一下，水平中心線完成。' },
      { act: 'clickCanvas', x: 0, y: -39, text: '接著畫垂直中心線，點下方 0, 負 39。' },
      { act: 'clickCanvas', x: 0, y: 39, text: '拉到上方 0, 正 39 點一下，十字對稱軸就完成了！' }
    ],
    p1_s2: () => [
      { act: 'clickTool', cmd: 'RECTANG', text: '點上方「矩形」按鈕，準備畫 138 乘以 60 的底座外框。' },
      { act: 'typeCmd', value: '-69,-30', text: '因為對稱原點，左下角就是負 69 逗號負 30，輸入後按 Enter。' },
      { act: 'typeCmd', value: '@138,60', text: '接著用相對座標輸入小老鼠 138 逗號 60 按 Enter，精準底座外框一次畫好！' }
    ],
    p1_s3: () => [
      { act: 'clickTool', cmd: 'FILLET', text: '點上方「圓角」按鈕，把底座四個直角倒成 R12。' },
      { act: 'typeCmd', value: 'R', text: '輸入 R 按 Enter 設定半徑。' },
      { act: 'typeCmd', value: '12', text: '輸入 12 按 Enter，半徑設為 R12。' },
      { act: 'clickCanvas', x: -69, y: -15, text: '點左下角相鄰的左邊線與底邊線，倒出第一個 R12。' },
      { act: 'clickCanvas', x: -30, y: -30, text: '看，左下角圓角完成！接著依序把另外三個角也倒完。' },
      { act: 'clickCanvas', x: 69, y: -15, text: '點右下角右邊線與底邊線。' },
      { act: 'clickCanvas', x: 30, y: -30, text: '右下角完成！' },
      { act: 'clickCanvas', x: 69, y: 15, text: '點右上角右邊線與頂邊線。' },
      { act: 'clickCanvas', x: 30, y: 30, text: '右上角完成！' },
      { act: 'clickCanvas', x: -69, y: 15, text: '最後點左上角左邊線與頂邊線。' },
      { act: 'clickCanvas', x: -30, y: 30, text: '四個 R12 圓角全數完成了！' }
    ],
    p1_s4: () => [
      { act: 'clickTool', cmd: 'CIRCLE', text: '點「圓」按鈕，準備利用圓心鎖點畫四個直徑 10 的固定孔！' },
      { act: 'clickCanvas', x: -57, y: 18, text: '滑鼠移到左上角 R12 圓弧的中心，看到綠色「圓心」鎖點點一下。' },
      { act: 'typeCmd', value: '5', text: '直徑 10 的半徑是 5，輸入 5 按 Enter！' },
      { act: 'clickCanvas', x: 57, y: 18, text: '接著點右上角圓心。' },
      { act: 'typeCmd', value: '5', text: '一樣輸入半徑 5 按 Enter。' },
      { act: 'clickCanvas', x: -57, y: -18, text: '點左下角圓心。' },
      { act: 'typeCmd', value: '5', text: '輸入 5 按 Enter。' },
      { act: 'clickCanvas', x: 57, y: -18, text: '最後點右下角圓心。' },
      { act: 'typeCmd', value: '5', text: '輸入 5 按 Enter，四個同心固定孔全部搞定！' }
    ],
    p1_s5: () => [
      { act: 'clickTool', cmd: 'RECTANG', text: '點「矩形」按鈕，畫中央寬 90、深 40 的直立主體方塊。' },
      { act: 'typeCmd', value: '-45,-20', text: '輸入左下角負 45 逗號負 20 按 Enter。' },
      { act: 'typeCmd', value: '@90,40', text: '輸入相對大小小老鼠 90 逗號 40 按 Enter，主體方塊完成！' }
    ],
    p1_s6: () => [
      { act: 'clickTool', cmd: 'FILLET', text: '別忘了試題右下角備註：未標註之圓角為 R3！點「圓角」按鈕。' },
      { act: 'typeCmd', value: 'R', text: '輸入 R 按 Enter 設定半徑。' },
      { act: 'typeCmd', value: '3', text: '輸入 3 按 Enter。' },
      { act: 'clickCanvas', x: -45, y: -10, text: '示範倒第一個左下角：點左邊線與底邊線。' },
      { act: 'clickCanvas', x: -20, y: -20, text: '左下角 R3 完成！接著用同樣手法把另外三個角一次補齊。' },
      { act: 'completeRest', text: '四個主體 R3 圓角全部完成！' }
    ],
    p1_s7: (ctx) => {
      const half = ctx.variantX / 2;
      return [
        { act: 'clickTool', cmd: 'OFFSET', text: `現在是關鍵的變更設計 X！目前選定 X 等於 ${ctx.variantX} 毫米，我們點「偏移」按鈕。` },
        { act: 'typeCmd', value: String(half), text: `因為要從中心線往上下兩側各偏一半，所以只輸入半寬 ${half}，按 Enter！` },
        { act: 'clickCanvas', x: 0, y: 0, text: '點選中間那條紅色的水平中心線。' },
        { act: 'clickCanvas', x: 0, y: 12, text: `往中心線的上方點一下，畫出上槽壁 Y 正 ${half}。` },
        { act: 'clickCanvas', x: 0, y: 0, text: '再點一次紅色水平中心線。' },
        { act: 'clickCanvas', x: 0, y: -12, text: `往下方點一下，畫出下槽壁 Y 負 ${half}，總寬剛好 ${ctx.variantX} 毫米！` }
      ];
    },
    p1_s8: () => [
      { act: 'clickTool', cmd: 'AMHOLE', text: '點黃色的「M5 螺孔」按鈕，一次放置含 3/4 細實線螺紋的標準 M5 攻牙孔。' },
      { act: 'clickCanvas', x: -35, y: 14, text: '依序點四個孔位：第一個在左上角負 35, 正 14。' },
      { act: 'clickCanvas', x: 35, y: 14, text: '第二個在右上角正 35, 正 14。' },
      { act: 'clickCanvas', x: -35, y: -14, text: '第三個在左下角負 35, 負 14。' },
      { act: 'clickCanvas', x: 35, y: -14, text: '第四個在右下角正 35, 負 14，四個 M5 攻牙孔都放好了！' }
    ],
    p1_s9: () => [
      { act: 'clickTool', cmd: 'AMPOWERDIM', text: '最後一步！點綠色的「增強標註」按鈕，自動套用 AM_5 標註圖層。' },
      { act: 'clickCanvas', x: -69, y: -18, text: '先標總長 138：點左邊緣端點。' },
      { act: 'clickCanvas', x: 69, y: -18, text: '再點右邊緣端點。' },
      { act: 'clickCanvas', x: 0, y: -44, text: '往下拉到空白處點一下，總長 138 標註完成！' },
      { act: 'clickCanvas', x: -57, y: 30, text: '接著標總寬 60：點上邊緣。' },
      { act: 'clickCanvas', x: -57, y: -30, text: '點下邊緣。' },
      { act: 'clickCanvas', x: -86, y: 0, text: '往左拉出並點一下，總寬 60 完成！' },
      { act: 'completeRest', text: '接著用相同方式補上圓角 R12 與其餘孔距標註 114、70、36、28！' }
    ],

    // ================= 單元 2：113301-1 左側視圖全剖 =================
    lv_s1: () => [
      { act: 'clickTool', cmd: 'AMCENTLINE', text: '先點紅色「中心線」，畫出左側視圖的垂直中心線與軸心線。' },
      { act: 'clickCanvas', x: 0, y: -6, text: '點下方 0, 負 6。' },
      { act: 'clickCanvas', x: 0, y: 94, text: '往上拉到 0, 94 點一下。' },
      { act: 'clickCanvas', x: -28, y: 50, text: '再畫水平軸心線，高度在 Y 等於 50 的位置，從負 28, 50 畫到正 28, 50。' },
      { act: 'clickCanvas', x: 28, y: 50, text: '雙中心線完成！' }
    ],
    lv_s2: () => [
      { act: 'clickTool', cmd: 'RECTANG', text: '點「矩形」畫出寬 60、高 15 的底座凸緣。' },
      { act: 'typeCmd', value: '-30,0', text: '輸入左下角負 30 逗號 0 按 Enter。' },
      { act: 'typeCmd', value: '30,15', text: '輸入右上角 30 逗號 15 按 Enter。' },
      { act: 'clickTool', cmd: 'RECTANG', text: '再點一次「矩形」，畫寬 40、頂面高度 87 的上方主體。' },
      { act: 'typeCmd', value: '-20,15', text: '輸入負 20 逗號 15 按 Enter。' },
      { act: 'typeCmd', value: '20,87', text: '輸入 20 逗號 87 按 Enter，倒 T 字外框就畫出來了！' }
    ],
    lv_s3: (ctx) => {
      const half = ctx.variantX / 2;
      return [
        { act: 'clickTool', cmd: 'RECTANG', text: `接著畫中央滑槽！目前變更設計 X 是 ${ctx.variantX} 毫米，深度 66 毫米，點「矩形」。` },
        { act: 'typeCmd', value: `-${half},21`, text: `從頂面 87 往下扣 66，槽底高度是 21，輸入負 ${half} 逗號 21 按 Enter。` },
        { act: 'typeCmd', value: `${half},87`, text: `右上角輸入正 ${half} 逗號 87 按 Enter，整理一下頂部開口！` },
        { act: 'completeRest', text: '滑槽開口與輪廓整理完成！' }
      ];
    },
    lv_s4: () => [
      { act: 'clickTool', cmd: 'LINE', text: '在右側畫出外蓋定位用的 Ø66 淺沉槽，深度只有 2 毫米！點「直線」。' },
      { act: 'clickCanvas', x: 20, y: 83, text: '從右上邊緣 20, 83 開始。' },
      { act: 'clickCanvas', x: 18, y: 83, text: '往左退 2 毫米到 18, 83。' },
      { act: 'clickCanvas', x: 18, y: 17, text: '往下畫 66 毫米到 18, 17。' },
      { act: 'clickCanvas', x: 20, y: 17, text: '再往右接回 20, 17。' },
      { act: 'completeRest', text: '修剪掉多餘右邊界線，右側 Ø66 淺槽就清楚呈現了！' }
    ],
    lv_s5: (ctx) => {
      const half = ctx.variantX / 2;
      return [
        { act: 'clickTool', cmd: 'LINE', text: '點「直線」，以軸心高度 50 為中心畫出左側 Ø20 和右側 Ø40 軸孔！' },
        { act: 'clickCanvas', x: -20, y: 60, text: '畫左側 Ø20 孔的上緣，從負 20, 60 到槽壁。' },
        { act: 'clickCanvas', x: -half, y: 60, text: '點到左槽壁完成上緣。' },
        { act: 'cancel', text: '' },
        { act: 'clickTool', cmd: 'LINE', text: '再畫左側 Ø20 孔的下緣，高度 40。' },
        { act: 'clickCanvas', x: -20, y: 40, text: '點負 20, 40。' },
        { act: 'clickCanvas', x: -half, y: 40, text: '連到左槽壁。' },
        { act: 'completeRest', text: `接著補上右側 Ø40 軸孔與右牆 M5 貫穿螺孔（目前 Y=${ctx.variantY} 個）剖面！` }
      ];
    },
    lv_s6: (ctx) => {
      const half = ctx.variantX / 2;
      const leftMid = (-20 - half) / 2;
      const rightMid = (half + 18) / 2;
      return [
        { act: 'clickTool', cmd: 'BHATCH', text: '現在用剖面線工具幫全剖視圖填上 45 度金屬剖面線！點「剖面線」。' },
        { act: 'clickCanvas', x: leftMid, y: 74, text: '點選左牆上半部金屬實體區域，看！45 度細實線立刻填滿。' },
        { act: 'clickCanvas', x: rightMid, y: 81, text: '再點右牆上半部實體區，自動避開 M5 螺孔！' },
        { act: 'clickCanvas', x: 0, y: 10, text: '最後點底座實體區域，所有孔洞與滑槽都乾淨留白，非常標準！' }
      ];
    },
    lv_s7: (ctx) => {
      const half = ctx.variantX / 2;
      const qVal = (40 - ctx.variantX) / 2 - 2;
      return [
        { act: 'clickTool', cmd: 'AMPOWERDIM', text: `點「增強標註」，特別注意連動尺寸問號等於 (40 減 ${ctx.variantX}) 除以 2 再減 2，算出來是 ${qVal} 毫米！` },
        { act: 'clickCanvas', x: -20, y: 87, text: '先標總厚 40，點左頂角。' },
        { act: 'clickCanvas', x: 20, y: 87, text: '點右頂角。' },
        { act: 'clickCanvas', x: 0, y: 102, text: '往上拉放置在上方，總厚 40 完成！' },
        { act: 'completeRest', text: `接著補齊 X=${ctx.variantX} (+0.018/0)、問號=${qVal} (+0.07/0) 以及 Ø20、Ø40、Ø66 與 66 的全部公差標註！` }
      ];
    },
    lv_s8: () => [
      { act: 'clickTool', cmd: 'AMSURFSYM', text: '點黃色「表面織構」工具，預設為最精密的 Ra 0.8。' },
      { act: 'clickCanvas', x: -15, y: 40, text: '點左側 Ø20 軸孔壁，放上第一個 Ra 0.8。' },
      { act: 'clickCanvas', x: 12, y: 30, text: '再點右側 Ø40 軸孔壁，放上第二個 Ra 0.8。' },
      { act: 'typeCmd', value: '3.2', text: '在下方輸入 3.2 按 Enter，切換為 Ra 3.2。' },
      { act: 'clickCanvas', x: 18, y: 78, text: '點右側 Ø66 淺槽底面放上 Ra 3.2！' },
      { act: 'completeRest', text: '補齊其餘槽底與台階表面織構符號，左側全剖視圖大功告成！' }
    ],

    // ================= 單元 3：113301-1 前視圖 =================
    fv_s1: () => [
      { act: 'clickTool', cmd: 'AMCENTLINE', text: '前視圖同樣中心線先行！點紅色「中心線」。' },
      { act: 'clickCanvas', x: 0, y: -8, text: '先畫垂直對稱中心線，從 0, 負 8 畫到 0, 96。' },
      { act: 'clickCanvas', x: 0, y: 96, text: '垂直中心線完成。' },
      { act: 'clickCanvas', x: -42, y: 50, text: '再畫高度 50 的水平軸心線，與左視圖高度完全平齊！' },
      { act: 'clickCanvas', x: 42, y: 50, text: '十字中心線完成！' }
    ],
    fv_s2: () => [
      { act: 'clickTool', cmd: 'RECTANG', text: '點「矩形」畫 138 乘以 15 的底座外框。' },
      { act: 'typeCmd', value: '-69,0', text: '輸入左下角負 69 逗號 0 按 Enter。' },
      { act: 'typeCmd', value: '69,15', text: '輸入右上角 69 逗號 15 按 Enter。' },
      { act: 'clickTool', cmd: 'RECTANG', text: '再畫寬 90、高至 87 的中央直立主體。' },
      { act: 'typeCmd', value: '-45,15', text: '輸入負 45 逗號 15 按 Enter。' },
      { act: 'typeCmd', value: '45,87', text: '輸入 45 逗號 87 按 Enter，接著挖出底部寬 75 深 5 的減輕槽！' },
      { act: 'completeRest', text: '前視圖外輪廓與底部減輕凹槽完成！' }
    ],
    fv_s3: () => [
      { act: 'clickTool', cmd: 'CIRCLE', text: '點「圓」按鈕，準備在交點 0,50 畫可見同心圓 Ø66 與 Ø40。' },
      { act: 'clickCanvas', x: 0, y: 50, text: '鎖定十字中心交點 0,50。' },
      { act: 'typeCmd', value: '33', text: 'Ø66 半徑是 33，輸入 33 按 Enter！' },
      { act: 'clickCanvas', x: 0, y: 50, text: '再次鎖定圓心 0,50。' },
      { act: 'typeCmd', value: '20', text: 'Ø40 半徑是 20，輸入 20 按 Enter！' }
    ],
    fv_s4: () => [
      { act: 'clickTool', cmd: 'CIRCLE', text: '點「圓」按鈕，先畫透過 Ø40 孔往內可見的 Ø20 內孔。' },
      { act: 'clickCanvas', x: 0, y: 50, text: '點圓心 0,50。' },
      { act: 'typeCmd', value: '10', text: '輸入半徑 10 按 Enter。' },
      { act: 'typeCmd', value: 'CL', text: '接著要畫用來定位 Y 個螺絲孔的紅色中心圓！在指令列打 CL 按 Enter 切到中心圓模式。' },
      { act: 'clickCanvas', x: 0, y: 50, text: '點圓心 0,50。' },
      { act: 'typeCmd', value: '25', text: '分度圓直徑是 50，輸入半徑 25 按 Enter，紅色 PCD 中心圓就完成囉！' }
    ],
    fv_s5: (ctx) => {
      const pts = getYHoleCoords(ctx.variantY);
      const list = [
        { act: 'clickTool', cmd: 'AMHOLE', text: `變更設計 Y 實戰！目前設定 Y 等於 ${ctx.variantY} 個，點「M5 螺孔」按鈕。` }
      ];
      pts.forEach((p, idx) => {
        list.push({
          act: 'clickCanvas',
          x: p.x,
          y: p.y,
          text: `把滑鼠移到 PCD 中心圓的${p.deg}位置，點一下放上第 ${idx + 1} 個 M5 螺絲孔！`
        });
      });
      return list;
    },
    fv_s6: () => [
      { act: 'clickTool', cmd: 'AMHIDDEN', text: '點青色虛線「隱藏線」按鈕，自動切換到 AM_3 圖層來補齊藏在裡面的構造！' },
      { act: 'clickCanvas', x: -45, y: 21, text: '先畫中央滑槽底面隱藏線，高度在 Y 等於 21（距頂面深 66），從左邊負 45, 21 開始。' },
      { act: 'clickCanvas', x: 45, y: 21, text: '拉到右邊正 45, 21 點一下，滑槽底線補齊了！' },
      { act: 'completeRest', text: '接著同樣用隱藏線補齊底座左右 4 個 Ø10 通孔與頂部 4 個 M5 盲孔虛線！' }
    ],
    fv_s7: () => [
      { act: 'clickTool', cmd: 'AMPOWERDIM', text: '最後加上高度標註與表面織構！先點綠色「增強標註」。' },
      { act: 'clickCanvas', x: 45, y: 87, text: '標總高 87：點主體頂部右角。' },
      { act: 'clickCanvas', x: 69, y: 0, text: '點底座最底面右角。' },
      { act: 'clickCanvas', x: 85, y: 44, text: '往右拉點一下，總高 87 完成！' },
      { act: 'clickTool', cmd: 'AMSURFSYM', text: '接著點黃色「表面織構」符號。' },
      { act: 'typeCmd', value: '3.2', text: '輸入 3.2 按 Enter。' },
      { act: 'clickCanvas', x: -20, y: 87, text: '點在主體頂面放上 Ra 3.2。' },
      { act: 'completeRest', text: '補齊軸中心高 50、凸緣 15、凹槽 75 與底面 Ra 12.5，整張前視圖完成！' }
    ]
  };

  global.getDemoScript = function (stepId, ctx) {
    const fn = SCRIPTS[stepId];
    return fn ? fn(ctx) : null;
  };
})(window);
