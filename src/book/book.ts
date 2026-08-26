export interface Book {
    id?: number;

    isbn: string;
    title: string;
    authors: string[];
    publisher: string;
    publishedDate: string;
    ndc: string;
    url: string;

    tags: string[];
    memo: string;
}