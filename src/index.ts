import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { XMLParser } from "fast-xml-parser";


interface NdlItem {
    "dc:title"?: string;
    "dc:creator"?: string | string[];
    "dc:publisher"?: string;
    "dcterms:issued"?: string;
    "dc:identifier"?: NdlIdentifier | NdlIdentifier[];
    "dc:subject"?: NdlSubject | NdlSubject[];
    link?: string;
}


interface NdlIdentifier {
    "#text"?: string;
    "@_xsi:type"?: string;
}


interface NdlSubject {
    "#text"?: string;
    "@_xsi:type"?: string;
}


interface NdlResponse {
    rss?: {
        channel?: {
            item?: NdlItem | NdlItem[];
        };
    };
}


/**
 * ISBNからNDLサーチを検索する
 */
async function getBookByISBN(
    isbn: string
): Promise<NdlItem | null> {

    // ハイフン・空白を除去
    const normalizedISBN = isbn.replace(/[-\s]/g, "");

    const url =
        "https://ndlsearch.ndl.go.jp/api/opensearch" +
        `?isbn=${encodeURIComponent(normalizedISBN)}` +
        "&cnt=1";

    console.log(`\nAPI Request: ${url}`);

    const response = await fetch(url);

    if (!response.ok) {
        const errorBody = await response.text();

        throw new Error(
            `NDL API request failed: ${response.status}\n` +
            errorBody
        );
    }

    const xml = await response.text();

    const parser = new XMLParser({
        ignoreAttributes: false
    });

    const data: NdlResponse = parser.parse(xml);

    const items = data.rss?.channel?.item;

    if (!items) {
        return null;
    }

    if (Array.isArray(items)) {
        return items[0];
    }

    return items;
}


/**
 * 配列で返ってくる可能性のある値を
 * 必ず配列として扱う
 */
function toArray<T>(value: T | T[] | undefined): T[] {

    if (value === undefined) {
        return [];
    }

    return Array.isArray(value) ? value : [value];
}


/**
 * dc:creatorから著者名を取得
 */
function getCreators(
    creator: string | string[] | undefined
): string {

    const creators = toArray(creator);

    if (creators.length === 0) {
        return "不明";
    }

    return creators.join(", ");
}


/**
 * dc:identifierからISBNを取得
 */
function getISBN(
    identifier: NdlIdentifier | NdlIdentifier[] | undefined
): string {

    const identifiers = toArray(identifier);

    const isbn = identifiers.find(
        (item) =>
            item["@_xsi:type"]?.includes("ISBN")
    );

    return isbn?.["#text"] ?? "不明";
}


/**
 * dc:subjectからNDCを取得
 */
function getNDC(
    subject: NdlSubject | NdlSubject[] | undefined
): string {

    const subjects = toArray(subject);

    const ndc = subjects.find(
        (item) =>
            item["@_xsi:type"]?.includes("NDC")
    );

    return ndc?.["#text"] ?? "不明";
}


/**
 * メイン処理
 */
async function main() {

    const rl = readline.createInterface({
        input,
        output
    });

    const isbn = await rl.question(
        "ISBNを入力してください: "
    );

    rl.close();

    try {

        const book = await getBookByISBN(isbn);

        if (book === null) {
            console.log(
                "\n書籍が見つかりませんでした。"
            );
            return;
        }

        console.log("\n===== 書誌情報 =====");

        console.log(
            `タイトル: ${book["dc:title"] ?? "不明"}`
        );

        console.log(
            `著者: ${getCreators(book["dc:creator"])}`
        );

        console.log(
            `出版社: ${book["dc:publisher"] ?? "不明"}`
        );

        console.log(
            `出版年月日: ${book["dcterms:issued"] ?? "不明"}`
        );

        console.log(
            `ISBN: ${getISBN(book["dc:identifier"])}`
        );

        console.log(
            `NDC: ${getNDC(book["dc:subject"])}`
        );

        console.log(
            `URL: ${book.link ?? "不明"}`
        );

    } catch (error) {

        console.error("\nエラー:", error);
    }
}


main();