# 関心から探す

日本語トップから /explore へ。npm ci と npm run build で out を生成。静的ホストでは /explore を /explore.html に解決する。標準では端末内で質問を分類する。保存は明示選択時のみ、テーマIDだけを30日間保管する。外部Cookieやアクセス解析は追加していない。

AI利用時は Cloudflare Pages の functions/api/explore.js を out と併せて配備し、GEMINI_API_KEY を secret、GEMINI_MODEL を構造化出力対応のモデルIDとして設定する。別ホストの場合は同じPOST経路を用意する。公開前に /api/explore にレート制限と利用上限を設定し、送信先・保存条件の開示を確認する。質問文はAI選択時にのみ送信し、アプリでは保存しない。外部サービスの保持方針は別途確認する。AIはカードの種類と順序を決める。研究内容はサイト内の日本語データ、試算は固定式を使う。

確認手順：バスを選び人数50で日額差引78,000円、保存オンで再読込後にテーマ復元、オフでCookie消去。AI未接続時はキーワード分類に戻る。接続後は自由質問でカードの選択順と実応答を確認する。

## 日本語トップの研究案内

拡張機能は extension 以下の Manifest V3。再梱包は (cd extension && zip -q ../public/research-guide.zip manifest.json popup.html *.js)。日本語トップでの個別表示と履歴の追加同意、拡張側の history 権限が必要。題名は拡張内に留め、ページには最大2個のテーマIDのみ渡す。拡張の権限はポップアップからも解除できる。

ブラウザ内蔵の日本語モデルが使えない場合は scripts/questions.json の12例から学習した文節予測ネットワークを使う。node scripts/train-questions.mjs で重みを再生成する。訪問者のデータは学習しない。

外部データは未契約・未有効化。Permutive の同一オリジン上の _psegs が既に利用可能である場合に限る連携口。提供元がサイト内個別化を許可し、同意処理・分類の意味と保存形式が確認できたら、NEXT_PUBLIC_PERMUTIVE_BUS、NEXT_PUBLIC_PERMUTIVE_MAAS、NEXT_PUBLIC_PERMUTIVE_AI、NEXT_PUBLIC_PERMUTIVE_POLICY に該当する公開コホートIDのみ設定してビルドする。未設定時は表示せず、外部SDKの読み込み、識別子の送信、提携先へのリクエストは行わない。
