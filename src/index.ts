import readline from "node:readline/promises";
import {
    stdin as input,
    stdout as output
} from "node:process";

import {
    getBookByISBN
} from "./ndl/ndlClient";

import {
    initializeDatabase,
    addBook,
    getBooks,
    deleteBook
} from "./db/database";

import { Book } from "./book/book";


async function main(): Promise<void> {

    initializeDatabase();

    const rl =
        readline.createInterface({
            input,
            output
        });

    try {

        while (true) {

            console.log(`
===== Book Management =====

1. ISBNから書誌情報を取得
2. 登録済み書籍を表示
3. 書籍を削除
4. 終了
`);

            const command =
                await rl.question("選択してください: ");

            if (command === "1") {

                await searchBook(rl);

            } else if (command === "2") {

                showBooks();

            } else if (command === "3") {

                await removeBook(rl);

            } else if (command === "4") {

                break;

            } else {

                console.log(
                    "無効な選択です。"
                );
            }
        }

    } finally {

        rl.close();
    }
}


async function searchBook(
    rl: readline.Interface
): Promise<void> {

    const isbn =
        await rl.question(
            "\nISBNを入力してください: "
        );

    try {

        const book =
            await getBookByISBN(isbn);

        if (!book) {

            console.log(
                "\n書籍が見つかりませんでした。"
            );

            return;
        }

        console.log(
            "\n===== NDL 書誌情報 ====="
        );

        printBook(book);


        const register =
            await rl.question(
                "\nこの書籍を登録しますか？ (y/n): "
            );

        if (
            register.toLowerCase() !== "y"
        ) {
            return;
        }


        // タグ入力
        const tags =
            await rl.question(
                "タグをカンマ区切りで入力してください: "
            );

        book.tags =
            tags
                .split(",")
                .map(tag => tag.trim())
                .filter(tag => tag.length > 0);


        // メモ入力
        book.memo =
            await rl.question(
                "メモを入力してください: "
            );


        const id =
            addBook(book);

        console.log(
            `\n登録しました。ID: ${id}`
        );

    } catch (error) {

        console.error(
            "\nエラー:",
            error
        );
    }
}


function printBook(book: Book): void {

    console.log(
        `ID: ${book.id ?? "未登録"}`
    );

    console.log(
        `ISBN: ${book.isbn}`
    );

    console.log(
        `タイトル: ${book.title}`
    );

    console.log(
        `著者: ${book.authors.join(", ")}`
    );

    console.log(
        `出版社: ${book.publisher}`
    );

    console.log(
        `出版年月日: ${book.publishedDate}`
    );

    console.log(
        `NDC: ${book.ndc}`
    );

    console.log(
        `URL: ${book.url}`
    );

    console.log(
        `タグ: ${book.tags.join(", ")}`
    );

    console.log(
        `メモ: ${book.memo}`
    );
}


function showBooks(): void {

    const books = getBooks();

    if (books.length === 0) {

        console.log(
            "\n登録されている書籍はありません。"
        );

        return;
    }

    console.log(
        "\n===== 登録済み書籍 ====="
    );

    for (const book of books) {

        console.log(
            `\n[${book.id}] ${book.title}`
        );

        console.log(
            `ISBN: ${book.isbn}`
        );

        console.log(
            `著者: ${book.authors.join(", ")}`
        );

        console.log(
            `タグ: ${book.tags.join(", ")}`
        );
    }
}


async function removeBook(
    rl: readline.Interface
): Promise<void> {

    const idString =
        await rl.question(
            "削除する書籍のID: "
        );

    const id =
        Number(idString);

    if (!Number.isInteger(id)) {

        console.log(
            "IDは整数で指定してください。"
        );

        return;
    }

    deleteBook(id);

    console.log(
        `ID ${id} の書籍を削除しました。`
    );
}


main();