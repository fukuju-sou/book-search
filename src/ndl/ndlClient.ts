import { XMLParser } from "fast-xml-parser";
import { Book } from "../book/book";


interface NdlIdentifier {
    "#text"?: string;
    "@_xsi:type"?: string;
}


interface NdlSubject {
    "#text"?: string;
    "@_xsi:type"?: string;
}


interface NdlItem {
    "dc:title"?: string;

    "dc:creator"?: string | string[];

    "dc:publisher"?: string;

    "dcterms:issued"?: string;

    "dc:identifier"?:
        | NdlIdentifier
        | NdlIdentifier[];

    "dc:subject"?:
        | NdlSubject
        | NdlSubject[];

    link?: string;
}


interface NdlResponse {
    rss?: {
        channel?: {
            item?: NdlItem | NdlItem[];
        };
    };
}


function toArray<T>(
    value: T | T[] | undefined
): T[] {

    if (value === undefined) {
        return [];
    }

    return Array.isArray(value)
        ? value
        : [value];
}


function getAuthors(
    creator: string | string[] | undefined
): string[] {

    return toArray(creator);
}


function getISBN(
    identifier:
        | NdlIdentifier
        | NdlIdentifier[]
        | undefined
): string {

    const identifiers = toArray(identifier);

    const isbn = identifiers.find(
        item =>
            item["@_xsi:type"]?.includes("ISBN")
    );

    return isbn?.["#text"] ?? "";
}


function getNDC(
    subject:
        | NdlSubject
        | NdlSubject[]
        | undefined
): string {

    const subjects = toArray(subject);

    const ndc = subjects.find(
        item =>
            item["@_xsi:type"]?.includes("NDC")
    );

    return ndc?.["#text"] ?? "";
}


export async function getBookByISBN(
    isbn: string
): Promise<Book | null> {

    const normalizedISBN =
        isbn.replace(/[-\s]/g, "");

    const url =
        "https://ndlsearch.ndl.go.jp/api/opensearch" +
        `?isbn=${encodeURIComponent(normalizedISBN)}` +
        "&cnt=1";

    const response = await fetch(url);

    if (!response.ok) {

        const errorBody =
            await response.text();

        throw new Error(
            `NDL API request failed: ${response.status}\n` +
            errorBody
        );
    }

    const xml = await response.text();

    const parser = new XMLParser({
        ignoreAttributes: false
    });

    const data: NdlResponse =
        parser.parse(xml);

    const items =
        data.rss?.channel?.item;

    if (!items) {
        return null;
    }

    const item =
        Array.isArray(items)
            ? items[0]
            : items;

    if (!item) {
        return null;
    }

    const book: Book = {

        isbn:
            getISBN(item["dc:identifier"])
            || normalizedISBN,

        title:
            item["dc:title"]
            ?? "",

        authors:
            getAuthors(item["dc:creator"]),

        publisher:
            item["dc:publisher"]
            ?? "",

        publishedDate:
            item["dcterms:issued"]
            ?? "",

        ndc:
            getNDC(item["dc:subject"]),

        url:
            item.link
            ?? "",

        tags: [],

        memo: ""
    };

    return book;
}