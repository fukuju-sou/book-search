import Database from "better-sqlite3";
import { Book } from "../book/book";


const db =
    new Database("database/books.db");


export function initializeDatabase(): void {

    db.exec(`
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            isbn TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            authors TEXT NOT NULL,
            publisher TEXT,
            published_date TEXT,
            ndc TEXT,
            url TEXT,
            tags TEXT NOT NULL,
            memo TEXT
        );
    `);
}


export function addBook(
    book: Book
): number {

    const stmt = db.prepare(`
        INSERT INTO books (
            isbn,
            title,
            authors,
            publisher,
            published_date,
            ndc,
            url,
            tags,
            memo
        )
        VALUES (
            @isbn,
            @title,
            @authors,
            @publisher,
            @publishedDate,
            @ndc,
            @url,
            @tags,
            @memo
        )
    `);

    const result = stmt.run({
        isbn: book.isbn,
        title: book.title,
        authors: JSON.stringify(book.authors),
        publisher: book.publisher,
        publishedDate: book.publishedDate,
        ndc: book.ndc,
        url: book.url,
        tags: JSON.stringify(book.tags),
        memo: book.memo
    });

    return Number(result.lastInsertRowid);
}


export function getBooks(): Book[] {

    const rows = db.prepare(`
        SELECT *
        FROM books
        ORDER BY id DESC
    `).all() as any[];

    return rows.map(row => ({
        id: row.id,
        isbn: row.isbn,
        title: row.title,
        authors: JSON.parse(row.authors),
        publisher: row.publisher,
        publishedDate: row.published_date,
        ndc: row.ndc,
        url: row.url,
        tags: JSON.parse(row.tags),
        memo: row.memo
    }));
}


export function getBookById(
    id: number
): Book | null {

    const row = db.prepare(`
        SELECT *
        FROM books
        WHERE id = ?
    `).get(id) as any;

    if (!row) {
        return null;
    }

    return {
        id: row.id,
        isbn: row.isbn,
        title: row.title,
        authors: JSON.parse(row.authors),
        publisher: row.publisher,
        publishedDate: row.published_date,
        ndc: row.ndc,
        url: row.url,
        tags: JSON.parse(row.tags),
        memo: row.memo
    };
}


export function deleteBook(
    id: number
): void {

    db.prepare(`
        DELETE FROM books
        WHERE id = ?
    `).run(id);
}


export function closeDatabase(): void {
    db.close();
}