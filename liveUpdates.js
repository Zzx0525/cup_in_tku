// =====================================================================
//  臨時異動設定檔（比賽當天只需要改這一個檔案）
// =====================================================================
//  改完存檔 → 重新上傳這個檔案 → 網頁約 1 分鐘內自動更新（觀眾不用重整）
//
//  ★ 每一筆異動寫成一行，前後用大括號 { }，結尾要有逗號 ,
//  ★ 文字一定要用英文半形雙引號 "…"，冒號、逗號也都用半形
//  ★ 寫完想檢查有沒有寫錯：打開網頁時在網址後面加上  ?check
//    （例如 index.html?check），寫錯或對不到比賽的會直接顯示出來
//
//  可用的動作（action）：
//
//  1) delay  延後／提前：某球類某天、從某時間開始的所有比賽順延 N 分鐘
//     { action: "delay", sport: "籃球", date: "12/5", from: "10:30", minutes: 20, note: "上一場延長賽，後續順延" },
//     － minutes 填負數就是提前（例如 -10）
//     － 只想動某個時段範圍：加 to: "13:00"（含 13:00 之前）
//     － 只想動某個場地：加 venue: "籃球場 一"
//     － 排球想只動男排／女排：加 stage: "男排"
//
//  2) cancel 取消某一場
//     { action: "cancel", sport: "羽球", date: "12/5", time: "10:40", venue: "羽球場 二", note: "隊伍棄權" },
//
//  3) edit   修改某一場（改時間、場地、隊伍都可以，寫在 set 裡面）
//     { action: "edit", sport: "籃球", date: "12/5", time: "13:00", venue: "籃球場 一",
//       set: { venue: "籃球場 二", teamA: "淡江大學", teamB: "東華大學" }, note: "改至二場" },
//
//  4) add    新增加賽（必填：sport、date、time、venue、teamA）
//     { action: "add", sport: "籃球", date: "12/5", stage: "加賽", time: "17:00", duration: 50,
//       venue: "籃球場 一", teamA: "A 隊", teamB: "B 隊", type: "final", note: "同分加賽" },
//     － type：prelim（藍）／final（橘）／rest（灰）
//
//  5) result 登記比分／勝負（比賽結束後填）
//     { action: "result", sport: "籃球", date: "12/5", time: "08:30", venue: "籃球場 一", scoreA: 78, scoreB: 65 },
//     － scoreA 是「左邊／先寫的那隊」(teamA)，scoreB 是右邊那隊；分數不要加引號
//     － 兩邊分數不同時，系統自動判定高分者勝；分數相同或沒有分數時請加 winner
//     － 手動指定勝方：winner: "A"（左邊隊）、winner: "B"（右邊隊），或直接寫隊名 winner: "屏東"
//     － 沒有比分只有勝負（例如棄權）：{ ..., winner: "A", note: "B 隊棄權" }
//     － 排球想顯示各局比分：加 detail: "25:20 / 23:25 / 15:12"（scoreA、scoreB 填大局數，如 2 和 1）
//     － 登記後這場會顯示「已結束」，勝方標「勝」，敗方變淡，並從「目前賽程」移除
//     － 登錯想改：直接把同一場那行的分數改掉；想撤銷：刪掉那一行
//
//  找比賽的條件（sport、date、time、venue）至少要寫到能唯一找到那一場。
//  也可以用 team: "淡江" 找隊名裡含有「淡江」的比賽。
//  多筆異動會「由上到下」依序套用。
//  要取消某筆異動、恢復原賽程：把那一行刪掉（或在前面加 //）即可。
// =====================================================================

// 置頂公告（會顯示在「目前賽程」上方；沒有公告就留空 []）
window.LIVE_NOTICES = [
  "目前籃球、羽球及女排的比分和勝負皆修改完成，男排的比分及勝負會在明天獲得正確資訊後更新(12/5)",
  "女排延誤10分鐘",
];

// 公告更新時間（選填，會顯示在公告旁）
window.LIVE_UPDATED_AT = "12/6 19:10";   // 例如 "12/5 10:12"

// 臨時異動清單
window.LIVE_UPDATES = [
  // ---------- 延後（只顯示延後時間，不顯示原因，所以不寫 note） ----------
  // 羽球 12/5：09:20 起所有場次順延 30 分鐘
  { action: "delay", sport: "羽球", date: "12/5", from: "09:20", minutes: 30 },

  // 排球 12/5：所有場地延後 20 分鐘
  { action: "delay", sport: "排球", date: "12/5", minutes: 20 },

  // 排球場地二 第三場（原 10:00）延後到共 60 分鐘 → 11:00 開打
  // 注意：from / to 要寫「已延後 20 分鐘之後」的時間（10:00 → 10:20）
  { action: "delay", sport: "排球", date: "12/5", venue: "室內場地二", from: "10:20", to: "10:20", minutes: 40 },

  // 排球後續場次（原 11:00 起，兩個場地）再順延 40 分鐘（累計 60 分鐘）
  { action: "delay", sport: "排球", date: "12/5", from: "11:20", minutes: 40 },

  //女排延誤
  { action: "delay", sport: "排球", date: "12/6", from: "10:00", minutes: 10, stage: "女排", note: "女排自 W-Q3 起延後 10 分鐘" },

  // ===== 籃球 =====
  // 12/5 籃球 08:30 籃球場 一：屏東大學 73 : 47 淡江大學，屏東大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "08:30", venue: "籃球場 一", scoreA: 73, scoreB: 47, winner: "A" },
  // 12/5 籃球 08:30 籃球場 二：師範大學 24 : 54 台東大學，台東大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "08:30", venue: "籃球場 二", scoreA: 24, scoreB: 54, winner: "B" },
  // 12/5 籃球 09:30 籃球場 二：嘉義大學 0 : 20 清華大學，清華大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "09:30", venue: "籃球場 二", scoreA: 0, scoreB: 20, winner: "B" },
  // 12/5 籃球 09:30 籃球場 一：台南大學 37 : 24 台中教育大學，台南大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "09:30", venue: "籃球場 一", scoreA: 37, scoreB: 24, winner: "A" },
  // 12/5 籃球 10:30 籃球場 一：屏東大學 53 : 34 東華大學，屏東大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "10:30", venue: "籃球場 一", scoreA: 53, scoreB: 34, winner: "A" },
  // 12/5 籃球 10:30 籃球場 二：師範大學 24 : 34 政治大學，政治大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "10:30", venue: "籃球場 二", scoreA: 24, scoreB: 34, winner: "B" },
  // 12/5 籃球 11:30 籃球場 一：台南大學 45 : 36 北教大教經，台南大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "11:30", venue: "籃球場 一", scoreA: 45, scoreB: 36, winner: "A" },
  // 12/5 籃球 11:30 籃球場 二：嘉義大學 0 : 20 北教大教育，北教大教育勝
  { action: "result", sport: "籃球", date: "12/5", time: "11:30", venue: "籃球場 二", scoreA: 0, scoreB: 20, winner: "B" },
  // 12/5 籃球 13:00 籃球場 一：淡江大學 53 : 46 東華大學，淡江大學勝
  { action: "result", sport: "籃球", date: "12/5", time: "13:30", venue: "籃球場 一", scoreA: 53, scoreB: 46, winner: "A" },
  // 12/5 籃球 14:00 籃球場 一：台東大學 vs 政治大學
  { action: "result", sport: "籃球", date: "12/5", time: "14:30", venue: "籃球場 一", scoreA: 29, scoreB: 16, winner: "A" },
  // 12/5 籃球 15:00 籃球場一：臺中教育大學 vs 北教大教經
  { action: "result", sport: "籃球", date: "12/5", time: "15:30", venue: "籃球場 一", scoreA: 29, scoreB: 56, winner: "B" },
  // 12/5 籃球 16:00 籃球場一：清華大學 vs 北教大教育
  { action: "result", sport: "籃球", date: "12/5", time: "16:30", venue: "籃球場 一", scoreA: 51, scoreB: 15, winner: "A" },
  // 12/6 籃球 08:30：屏東大學 vs 臺東大學（編號 A），45：32，屏東大學勝。
  { action: "result", sport: "籃球", date: "12/6", time: "08:30", venue: "籃球場 一", scoreA: 45, scoreB: 32, winner: "A" },
  // 12/6 籃球 09:30：臺南大學 vs 清華大學（編號 B），46：41，臺南大學勝。
  { action: "result", sport: "籃球", date: "12/6", time: "09:30", venue: "籃球場 一", scoreA: 46, scoreB: 41, winner: "A" },
  // 12/6 籃球 11:00 籃球場一（籃球・季軍賽）：台東 42 : 29 清華，台東勝
  { action: "result", sport: "籃球", date: "12/6", time: "11:00", venue: "籃球場 一", scoreA: 42, scoreB: 29, winner: "A" },
  // 12/6 籃球 11:30 籃球場一（籃球・冠亞賽）：屏東 53 : 44 台南，屏東勝
  { action: "result", sport: "籃球", date: "12/6", time: "11:30", venue: "籃球場 一", scoreA: 53, scoreB: 44, winner: "A" },

  
  // ===== 排球（比分為「局數」，例如 2 : 0）=====
  // 12/5 排球 08:00 室內場地一（女排・預賽）：1 暨南大學 0 : 2 2 彰師大，2 彰師大勝
  { action: "result", sport: "排球", date: "12/5", time: "08:00", venue: "室內場地一", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/5 排球 09:00 室內場地一（女排・預賽）：5 清華大學 0 : 2 6 淡江大學，6 淡江大學勝
  { action: "result", sport: "排球", date: "12/5", time: "09:00", venue: "室內場地一", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/5 排球 10:00 室內場地一（女排・預賽）：9 臺中教大 2 : 0 10 中正大學，9 臺中教大勝
  { action: "result", sport: "排球", date: "12/5", time: "10:00", venue: "室內場地一", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 11:00 室內場地一（女排・預賽）：1 暨南大學 0 : 2 3 臺北教大（教育），3 臺北教大（教育）勝
  { action: "result", sport: "排球", date: "12/5", time: "11:00", venue: "室內場地一", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/5 排球 12:00 室內場地一（女排・預賽）：5 清華大學 1 : 2 7 高師大，7 高師大勝
  { action: "result", sport: "排球", date: "12/5", time: "12:00", venue: "室內場地一", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/5 排球 13:00 室內場地一（女排・預賽）：9 臺中教大 2 : 0 11 臺北教大（教經管），9 臺中教大勝
  { action: "result", sport: "排球", date: "12/5", time: "13:00", venue: "室內場地一", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 14:00 室內場地一（女排・預賽）：12 政治大學 1 : 2 14 北市大，14 北市大勝
  { action: "result", sport: "排球", date: "12/5", time: "14:00", venue: "室內場地一", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/5 排球 15:00 室內場地一（女排・預賽）：1 暨南大學 2 : 1 4 屏東大學，1 暨南大學勝
  { action: "result", sport: "排球", date: "12/5", time: "15:00", venue: "室內場地一", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/5 排球 16:00 室內場地一（女排・預賽）：2 彰師大 2 : 0 3 臺北教大（教育），2 彰師大勝
  { action: "result", sport: "排球", date: "12/5", time: "16:00", venue: "室內場地一", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 17:00 室內場地一（女排・預賽）：5 清華大學 2 : 0 8 臺南大學，5 清華大學勝
  { action: "result", sport: "排球", date: "12/5", time: "17:00", venue: "室內場地一", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 08:00 室內場地二（女排・預賽）：3 臺北教大（教育） 2 : 1 4 屏東大學，3 臺北教大（教育）勝
  { action: "result", sport: "排球", date: "12/5", time: "08:00", venue: "室內場地二", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/5 排球 09:00 室內場地二（女排・預賽）：7 高師大 1 : 2 8 臺南大學，8 臺南大學勝
  { action: "result", sport: "排球", date: "12/5", time: "09:00", venue: "室內場地二", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/5 排球 10:00 室內場地二（女排・預賽）：12 政治大學 2 : 0 13 嘉義大學，12 政治大學勝
  { action: "result", sport: "排球", date: "12/5", time: "10:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 11:00 室內場地二（女排・預賽）：2 彰師大 2 : 0 4 屏東大學，2 彰師大勝
  { action: "result", sport: "排球", date: "12/5", time: "11:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 12:00 室內場地二（女排・預賽）：6 淡江大學 1 : 2 8 臺南大學，8 臺南大學勝
  { action: "result", sport: "排球", date: "12/5", time: "12:00", venue: "室內場地二", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/5 排球 13:00 室內場地二（男排・預賽）：1 臺中教大 2 : 0 2 政治大學，1 臺中教大勝
  { action: "result", sport: "排球", date: "12/5", time: "13:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 14:00 室內場地二（男排・預賽）：5 臺南大學 1 : 2 6 清華大學，6 清華大學勝
  { action: "result", sport: "排球", date: "12/5", time: "14:00", venue: "室內場地二", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/5 排球 15:00 室內場地二（男排・預賽）：3 臺北教大 2 : 0 4 嘉義大學，3 臺北教大勝
  { action: "result", sport: "排球", date: "12/5", time: "15:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 16:00 室內場地二（男排・預賽）：8 北市大 2 : 1 9 台灣師大，8 北市大勝
  { action: "result", sport: "排球", date: "12/5", time: "16:00", venue: "室內場地二", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/5 排球 18:00 室內場地一（女排・預賽）：6 淡江大學 2 : 1 7 高師大，6 淡江大學勝
  { action: "result", sport: "排球", date: "12/5", time: "18:00", venue: "室內場地一", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/5 排球 19:00 室內場地一（女排・預賽）：10 中正大學 2 : 0 11 臺北教大（教經管），10 中正大學勝
  { action: "result", sport: "排球", date: "12/5", time: "19:00", venue: "室內場地一", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 20:00 室內場地一（女排・預賽）：13 嘉義大學 0 : 2 14 北市大，14 北市大勝
  { action: "result", sport: "排球", date: "12/5", time: "20:00", venue: "室內場地一", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/5 排球 13:00 室內場地二（男排・預賽）：1 臺中教大 2 : 0 2 政治大學，1 臺中教大勝
  { action: "result", sport: "排球", date: "12/5", time: "13:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 14:00 室內場地二（男排・預賽）：5 臺南大學 1 : 2 6 清華大學，6 清華大學勝
  { action: "result", sport: "排球", date: "12/5", time: "14:00", venue: "室內場地二", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/5 排球 15:00 室內場地二（男排・預賽）：3 臺北教大 2 : 0 4 嘉義大學，3 臺北教大勝
  { action: "result", sport: "排球", date: "12/5", time: "15:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 16:00 室內場地二（男排・預賽）：8 北市大 2 : 1 9 台灣師大，8 北市大勝
  { action: "result", sport: "排球", date: "12/5", time: "16:00", venue: "室內場地二", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/5 排球 17:00 室內場地二（男排・預賽）：1 臺中教大 2 : 1 3 臺北教大，1 臺中教大勝
  { action: "result", sport: "排球", date: "12/5", time: "17:00", venue: "室內場地二", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/5 排球 18:00 室內場地二（男排・預賽）：2 政治大學 0 : 2 4 嘉義大學，4 嘉義大學勝
  { action: "result", sport: "排球", date: "12/5", time: "18:00", venue: "室內場地二", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/5 排球 19:00 室內場地二（男排・預賽）：5 臺南大學 2 : 0 7 台東大學，5 臺南大學勝
  { action: "result", sport: "排球", date: "12/5", time: "19:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/5 排球 20:00 室內場地二（男排・預賽）：8 北市大 2 : 0 10 臺北教大（教經管，退賽），8 北市大勝
  { action: "result", sport: "排球", date: "12/5", time: "20:00", venue: "室內場地二", scoreA: 2, scoreB: 0, winner: "A" },
    
  // 12/6 排球 男排 08:00 中教大 2：0 嘉義大學，中教大勝
  { action: "result", sport: "排球", date: "12/6", time: "08:00", venue: "男排場地一", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/6 排球 男排 09:00 清華大學 0：2 台東大學，台東勝
  { action: "result", sport: "排球", date: "12/6", time: "09:00", venue: "男排場地一", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/6 勝隊： 彰化師範大學 敗隊： 政治大學 賽事編號： W-Q1
  { action: "result", sport: "排球", date: "12/6", time: "08:00", venue: "女排場地", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/6 賽事編號： W-Q2 賽程順序： 台南大學 vs 中正大學 勝隊： 中正大學
  { action: "result", sport: "排球", date: "12/6", time: "09:00", venue: "女排場地", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/6 排球 10:00 男排場地一（男排・預賽）：政大 0 : 2 臺北教大（教育），臺北教大（教育）勝
  { action: "result", sport: "排球", date: "12/6", time: "10:00", venue: "男排場地一", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/6 排球 11:00 女排場地（女排・淘汰賽）：D組冠軍（北市大）2 : 0 A組亞軍（北教大），D組冠軍（北市大）勝
  { action: "result", sport: "排球", date: "12/6", time: "11:00", venue: "女排場地", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/6 排球 12:10 女排場地（女排・四強賽 W-S1）：W-Q1勝隊（彰師）0 : 2 W-Q2勝隊（中正），中正勝，晉級冠亞賽
  { action: "result", sport: "排球", date: "12/6", time: "12:10", venue: "女排場地", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/6 排球 12:00 男排場地一（男排・淘汰賽 M-R1）：台東 1 : 2 台灣師大，台灣師大勝
  { action: "result", sport: "排球", date: "12/6", time: "12:00", venue: "男排場地一", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/6 排球 10:00 女排場地（女排・四強賽 W-Q3）：淡江 2 : 0 中教大，淡江勝，晉級冠亞賽
  { action: "result", sport: "排球", date: "12/6", time: "10:00", venue: "女排場地", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/6 排球 13:10 女排場地（女排・四強賽 W-S2）：淡江 0 : 2 北市大，北市大勝，晉級冠亞賽
  { action: "result", sport: "排球", date: "12/6", time: "13:10", venue: "女排場地", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/6 排球 13:00 男排場地一（男排・四強賽 M-S1）：北市大 1 : 2 國立臺北教育大學，國立臺北教育大學勝，晉級冠亞賽
  { action: "result", sport: "排球", date: "12/6", time: "13:00", venue: "男排場地一", scoreA: 1, scoreB: 2, winner: "B" },
  // 12/6 排球 14:00 女排場地(季軍賽) 淡江 vs 彰師大 2：0 淡江 季軍
  { action: "result", sport: "排球", date: "12/6", time: "14:00", venue: "女排場地", teamA: "淡江大學", teamB: "彰師大", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/6 排球 14:00 男排場地一（男排・四強賽 M-S2）：台灣師大 2 : 0 臺中教大，台灣師大勝，晉級冠亞賽
  { action: "result", sport: "排球", date: "12/6", time: "14:00", venue: "男排場地一", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/6 排球 15:10 女排場地（女排・冠亞賽）：北市大 2 : 0 中正，北市大勝
  { action: "result", sport: "排球", date: "12/6", time: "15:10", venue: "女排場地", scoreA: 2, scoreB: 0, winner: "A" },
  // 12/6 排球 15:00 男排場地一（男排・四強賽 M-S2）：臺南大學 2 : 1 北教大，臺南大學勝，晉級冠亞賽
  { action: "result", sport: "排球", date: "12/6", time: "15:00", venue: "男排場地一", scoreA: 2, scoreB: 1, winner: "A" },
  // 12/6 排球 16:00 男排場地一（男排・季軍賽）：中教大 0 : 2 北教大，北教大勝
  { action: "result", sport: "排球", date: "12/6", time: "16:00", venue: "男排場地一", scoreA: 0, scoreB: 2, winner: "B" },
  // 12/6 排球 16:00 男排場地二（男排・冠亞賽）：台灣師大 2 : 0 臺南大學，台灣師大勝
  { action: "result", sport: "排球", date: "12/6", time: "16:00", venue: "男排場地二", scoreA: 2, scoreB: 0, winner: "A" },
  
  // ===== 羽球 =====
  // 12/5 羽球 08:00 羽球場 一：北教大A 5 : 0 東華教行，北教大A勝
  { action: "result", sport: "羽球", date: "12/5", time: "08:00", venue: "羽球場 一", scoreA: 5, scoreB: 0, winner: "A" },
  // 12/5 羽球 08:00 羽球場 二：台南大學 5 : 0 東華教育，台南大學勝
  { action: "result", sport: "羽球", date: "12/5", time: "08:00", venue: "羽球場 二", scoreA: 5, scoreB: 0, winner: "A" },
  // 12/5 羽球 08:00 羽球場 四：中正大學 2 : 3 政治，政治勝
  { action: "result", sport: "羽球", date: "12/5", time: "08:00", venue: "羽球場 四", scoreA: 2, scoreB: 3, winner: "B" },
  // 12/5 羽球 08:00 羽球場 三：清華大學A 2 : 3 台師大，台師大勝
  { action: "result", sport: "羽球", date: "12/5", time: "08:00", venue: "羽球場 三", scoreA: 2, scoreB: 3, winner: "B" },
  // 12/5 羽球 09:20（延後後 09:50） 羽球場 一：北市大 5 : 0 清華大學B，北市大勝
  { action: "result", sport: "羽球", date: "12/5", time: "09:20", venue: "羽球場 一", scoreA: 5, scoreB: 0, winner: "A" },
  // 12/5 羽球 09:20（延後後 09:50） 羽球場 二：北教大A 0 : 5 台南大學，台南大學勝
  { action: "result", sport: "羽球", date: "12/5", time: "09:20", venue: "羽球場 二", scoreA: 0, scoreB: 5, winner: "B" },
  // 12/5 羽球 09:20（延後後 09:50） 羽球場 三：東華教行 1 : 4 東華教育，東華教育勝
  { action: "result", sport: "羽球", date: "12/5", time: "09:20", venue: "羽球場 三", scoreA: 1, scoreB: 4, winner: "B" },
  // 12/5 羽球 09:20（延後後 09:50） 羽球場 四：清華大學A 3 : 2 北教大B，清華大學A勝
  { action: "result", sport: "羽球", date: "12/5", time: "09:20", venue: "羽球場 四", scoreA: 3, scoreB: 2, winner: "A" },
  // 12/5 羽球 10:40（延後後 11:10） 羽球場 二：北市大 3 : 2 台中教育大學，北市大勝
  { action: "result", sport: "羽球", date: "12/5", time: "10:40", venue: "羽球場 二", scoreA: 3, scoreB: 2, winner: "A" },
  // 12/5 羽球 10:40（延後後 11:10） 羽球場 四：東華教行 0 : 5 台南大學，台南大學勝
  { action: "result", sport: "羽球", date: "12/5", time: "10:40", venue: "羽球場 四", scoreA: 0, scoreB: 5, winner: "B" },
  // 12/5 羽球 10:40（延後後 11:10） 羽球場 三：北教大A 1 : 4 東華教育，東華教育勝
  { action: "result", sport: "羽球", date: "12/5", time: "10:40", venue: "羽球場 三", scoreA: 1, scoreB: 4, winner: "B" },
  // 12/5 羽球 10:40（延後後 11:10） 羽球場 一：中正大學 4 : 1 北教大教經，中正大學勝
  { action: "result", sport: "羽球", date: "12/5", time: "10:40", venue: "羽球場 一", scoreA: 4, scoreB: 1, winner: "A" },
  // 12/5 羽球 12:00（延後後 12:30） 羽球場 三：清華教科B 0 : 5 台中教育大學，台中教育大學勝
  { action: "result", sport: "羽球", date: "12/5", time: "12:00", venue: "羽球場 三", scoreA: 0, scoreB: 5, winner: "B" },
  // 12/5 羽球 12:00（延後後 12:30） 羽球場 一：台師大 2 : 3 北教大B，北教大B勝
  { action: "result", sport: "羽球", date: "12/5", time: "12:00", venue: "羽球場 一", scoreA: 2, scoreB: 3, winner: "B" },
  // 12/5 羽球 12:00（延後後 12:30） 羽球場 二：政治大學 2 : 3 北教大教經，北教大教經勝
  { action: "result", sport: "羽球", date: "12/5", time: "12:00", venue: "羽球場 二", scoreA: 2, scoreB: 3, winner: "B" },
  // 12/5 羽球 13:20 羽球場一：A冠（臺南大學）vs D亞（臺中教育大學）
  { action: "result", sport: "羽球", date: "12/5", time: "13:20", venue: "羽球場 一", scoreA: 3, scoreB: 1, winner: "A" },
  // 12/5 羽球 13:20 羽球場三：C冠（中正大學）vs B亞（臺師大）
  { action: "result", sport: "羽球", date: "12/5", time: "13:20", venue: "羽球場 三", scoreA: 0, scoreB: 3, winner: "B" },
  // 12/5 羽球 13:20 羽球場二：B冠（清華大學A）vs C亞（政治大學）
  { action: "result", sport: "羽球", date: "12/5", time: "13:20", venue: "羽球場 二", scoreA: 3, scoreB: 2, winner: "A" },
  // 12/5 羽球 13:20 羽球場四：D冠（北市大）vs A亞（東華教育）
  { action: "result", sport: "羽球", date: "12/5", time: "13:20", venue: "羽球場 四", scoreA: 3, scoreB: 1, winner: "A" },
  // 12/5 羽球 14:40 羽球場一：四強賽一（臺師大）vs 四強賽一（北市大）
  { action: "result", sport: "羽球", date: "12/5", time: "14:40", venue: "羽球場 一", scoreA: 3, scoreB: 0, winner: "A" },
  // 12/5 羽球 14:40 羽球場二：四強賽二（臺南大學）vs 四強賽二（清華大學A）
  { action: "result", sport: "羽球", date: "12/5", time: "14:40", venue: "羽球場 二", scoreA: 3, scoreB: 1, winner: "A" },
  // 12/5 羽球 16:00 羽球場二：冠亞賽（臺南大學 vs 臺灣師範大學）
  { action: "result", sport: "羽球", date: "12/5", time: "16:00", venue: "羽球場 二", scoreA: 2, scoreB: 3, winner: "B" },
  // 12/5 羽球 季軍(清華A vs 北市大)
  { action: "result", sport: "羽球", date: "12/5", time: "16:00", venue: "羽球場 一", scoreA: 1, scoreB: 3, winner: "B" },

  window.LIVE_PODIUM = {
    籃球: { champion: "國立屏東大學 教育學系", runnerUp: "國立臺南大學 教育學系", third: "國立臺東大學 教育學系" },
    女排: { champion: "臺北市立大學 教育學系", runnerUp: "國立中正大學 成人及繼續教育學系", third: "淡江大學 教育科技學系" },
    男排: { champion: "國立臺灣師範大學 教育學系", runnerUp: "國立臺南大學 教育學系", third: "國立臺北教育大學 教育學系" },
    羽球: { champion: "國立臺南大學 教育學系", runnerUp: "國立臺灣師範大學 教育學系", third: "臺北市立大學 教育學系" },
  }
];
