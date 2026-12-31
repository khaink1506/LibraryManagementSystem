-- Sample data for the dev profile only (spring.flyway.locations in application.yml): 8 genres and 50 books.
-- Repeatable, so it never takes a version number from db/migration. It runs again whenever this file changes, hence it
-- only adds what is missing: a book whose ISBN exists is left untouched (except the old cover link below), and so are
-- existing authors and genres.

INSERT INTO genres (name, icon, color, created_at, updated_at)
SELECT s.name, s.icon, s.color, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)
FROM (
    SELECT 'Văn học' AS name, 'feather' AS icon, '#8B5CF6' AS color UNION ALL
    SELECT 'Thiếu nhi', 'sparkles', '#EC4899' UNION ALL
    SELECT 'Kỳ ảo và viễn tưởng', 'rocket', '#6366F1' UNION ALL
    SELECT 'Trinh thám', 'book-open', '#64748B' UNION ALL
    SELECT 'Khoa học', 'atom', '#0EA5E9' UNION ALL
    SELECT 'Lịch sử', 'landmark', '#F97316' UNION ALL
    SELECT 'Kinh tế', 'briefcase', '#22C55E' UNION ALL
    SELECT 'Công nghệ', 'laptop', '#14B8A6'
) s
WHERE NOT EXISTS (SELECT 1 FROM genres g WHERE g.parent_id IS NULL AND g.name = s.name COLLATE utf8mb4_0900_as_ci);

-- author: names in order, joined by ", " as the app writes books.author
CREATE TEMPORARY TABLE seed_books (
    isbn           CHAR(13)      PRIMARY KEY,
    title          VARCHAR(255)  NOT NULL,
    author         VARCHAR(255)  NOT NULL,
    publisher      VARCHAR(255)  NOT NULL,
    published_year INT           NOT NULL,
    genre          VARCHAR(100)  COLLATE utf8mb4_0900_as_ci NOT NULL,
    description    VARCHAR(4000) NOT NULL
);

INSERT INTO seed_books (isbn, title, author, publisher, published_year, genre, description) VALUES
    ('9780743273565', 'The Great Gatsby', 'F. Scott Fitzgerald', 'Scribner', 2004, 'Văn học',
     'Giấc mơ Mỹ và mối tình ám ảnh của Jay Gatsby giữa thập niên 1920.'),
    ('9780061120084', 'To Kill a Mockingbird', 'Harper Lee', 'Harper Perennial', 2006, 'Văn học',
     'Một vụ án phân biệt chủng tộc ở miền Nam nước Mỹ qua mắt cô bé Scout.'),
    ('9780451524935', 'Nineteen Eighty-Four', 'George Orwell', 'Signet Classics', 1961, 'Văn học',
     'Xã hội toàn trị nơi Anh Cả theo dõi mọi người.'),
    ('9780141439518', 'Pride and Prejudice', 'Jane Austen', 'Penguin Classics', 2002, 'Văn học',
     'Chuyện tình giữa Elizabeth Bennet và Darcy, vượt qua kiêu hãnh và định kiến.'),
    ('9780316769488', 'The Catcher in the Rye', 'J.D. Salinger', 'Little, Brown', 1991, 'Văn học',
     'Vài ngày lang thang ở New York của cậu thiếu niên Holden Caulfield.'),
    ('9780061122415', 'The Alchemist', 'Paulo Coelho', 'HarperOne', 2006, 'Văn học',
     'Hành trình đi tìm kho báu và vận mệnh của chàng chăn cừu Santiago.'),
    ('9780060883287', 'One Hundred Years of Solitude', 'Gabriel García Márquez', 'Harper Perennial', 2006, 'Văn học',
     'Bảy thế hệ dòng họ Buendía ở ngôi làng Macondo.'),
    ('9780141441146', 'Jane Eyre', 'Charlotte Brontë', 'Penguin Classics', 2006, 'Văn học',
     'Cô gia sư mồ côi đi tìm tự do và tình yêu.'),
    ('9781594631931', 'The Kite Runner', 'Khaled Hosseini', 'Riverhead Books', 2013, 'Văn học',
     'Tình bạn, sự phản bội và chuộc lỗi giữa Afghanistan biến động.'),
    ('9780156012195', 'The Little Prince', 'Antoine de Saint-Exupéry', 'Harcourt', 2000, 'Thiếu nhi',
     'Cuộc gặp giữa người phi công và hoàng tử bé đến từ tiểu hành tinh.'),
    ('9780590353427', 'Harry Potter and the Sorcerer''s Stone', 'J.K. Rowling', 'Scholastic', 1998, 'Thiếu nhi',
     'Cậu bé Harry phát hiện mình là phù thủy và nhập học trường Hogwarts.'),
    ('9780064400558', 'Charlotte''s Web', 'E.B. White', 'HarperCollins', 2001, 'Thiếu nhi',
     'Tình bạn giữa chú lợn Wilbur và cô nhện Charlotte.'),
    ('9780142410318', 'Charlie and the Chocolate Factory', 'Roald Dahl', 'Puffin Books', 2007, 'Thiếu nhi',
     'Cậu bé Charlie bước vào nhà máy sô-cô-la kỳ diệu của Willy Wonka.'),
    ('9780142410370', 'Matilda', 'Roald Dahl', 'Puffin Books', 2007, 'Thiếu nhi',
     'Cô bé thiên tài mê sách đối đầu với bà hiệu trưởng hung dữ.'),
    ('9780064471046', 'The Lion, the Witch and the Wardrobe', 'C.S. Lewis', 'HarperCollins', 1994, 'Thiếu nhi',
     'Bốn anh em bước qua tủ áo vào xứ Narnia.'),
    ('9780547928227', 'The Hobbit', 'J.R.R. Tolkien', 'Houghton Mifflin Harcourt', 2012, 'Kỳ ảo và viễn tưởng',
     'Chuyến phiêu lưu giành lại kho báu của hobbit Bilbo Baggins.'),
    ('9780618640157', 'The Lord of the Rings', 'J.R.R. Tolkien', 'Houghton Mifflin', 2005, 'Kỳ ảo và viễn tưởng',
     'Cuộc hành trình phá hủy chiếc Nhẫn Chúa ở Trung Địa.'),
    ('9780441172719', 'Dune', 'Frank Herbert', 'Ace Books', 1990, 'Kỳ ảo và viễn tưởng',
     'Cuộc tranh giành hành tinh sa mạc Arrakis, nơi duy nhất có hương dược.'),
    ('9780345391803', 'The Hitchhiker''s Guide to the Galaxy', 'Douglas Adams', 'Del Rey', 1995, 'Kỳ ảo và viễn tưởng',
     'Cuộc du hành hài hước khắp thiên hà sau khi Trái Đất bị phá hủy.'),
    ('9780060850524', 'Brave New World', 'Aldous Huxley', 'Harper Perennial', 2006, 'Kỳ ảo và viễn tưởng',
     'Xã hội tương lai nơi con người được sản xuất và an bài hạnh phúc.'),
    ('9781451673319', 'Fahrenheit 451', 'Ray Bradbury', 'Simon & Schuster', 2012, 'Kỳ ảo và viễn tưởng',
     'Người lính cứu hỏa chuyên đốt sách bắt đầu hoài nghi công việc của mình.'),
    ('9780553293357', 'Foundation', 'Isaac Asimov', 'Bantam Spectra', 1991, 'Kỳ ảo và viễn tưởng',
     'Kế hoạch bảo tồn tri thức trước sự sụp đổ của đế chế ngân hà.'),
    ('9780812550702', 'Ender''s Game', 'Orson Scott Card', 'Tor Books', 1994, 'Kỳ ảo và viễn tưởng',
     'Cậu bé Ender được huấn luyện để chỉ huy cuộc chiến ngoài vũ trụ.'),
    ('9780060853983', 'Good Omens', 'Terry Pratchett, Neil Gaiman', 'HarperTorch', 2006, 'Kỳ ảo và viễn tưởng',
     'Thiên thần và ác quỷ hợp sức ngăn ngày tận thế.'),
    ('9780307474278', 'The Da Vinci Code', 'Dan Brown', 'Anchor', 2009, 'Trinh thám',
     'Giáo sư Langdon giải mã bí ẩn sau một vụ án mạng ở bảo tàng Louvre.'),
    ('9780307588371', 'Gone Girl', 'Gillian Flynn', 'Broadway Books', 2014, 'Trinh thám',
     'Người vợ mất tích đúng ngày kỷ niệm cưới và người chồng bị nghi ngờ.'),
    ('9780062073488', 'And Then There Were None', 'Agatha Christie', 'Harper', 2011, 'Trinh thám',
     'Mười người trên đảo hoang lần lượt bị sát hại.'),
    ('9780062693662', 'Murder on the Orient Express', 'Agatha Christie', 'William Morrow', 2017, 'Trinh thám',
     'Thám tử Poirot điều tra án mạng trên chuyến tàu bị kẹt trong tuyết.'),
    ('9780307454546', 'The Girl with the Dragon Tattoo', 'Stieg Larsson', 'Vintage Crime', 2009, 'Trinh thám',
     'Nhà báo và nữ tin tặc lần theo một vụ mất tích đã mấy chục năm.'),
    ('9780553380163', 'A Brief History of Time', 'Stephen Hawking', 'Bantam', 1998, 'Khoa học',
     'Vũ trụ, hố đen và thời gian dành cho người đọc phổ thông.'),
    ('9780345539434', 'Cosmos', 'Carl Sagan', 'Ballantine Books', 2013, 'Khoa học',
     'Hành trình khám phá vũ trụ và lịch sử khoa học.'),
    ('9780199291151', 'The Selfish Gene', 'Richard Dawkins', 'Oxford University Press', 2006, 'Khoa học',
     'Tiến hóa nhìn từ góc độ của gen.'),
    ('9780374533557', 'Thinking, Fast and Slow', 'Daniel Kahneman', 'Farrar, Straus and Giroux', 2013, 'Khoa học',
     'Hai hệ thống tư duy và những thiên kiến trong quyết định của con người.'),
    ('9781400052189', 'The Immortal Life of Henrietta Lacks', 'Rebecca Skloot', 'Broadway Books', 2011, 'Khoa học',
     'Câu chuyện người phụ nữ có tế bào làm thay đổi y học.'),
    ('9780062316097', 'Sapiens', 'Yuval Noah Harari', 'Harper', 2015, 'Lịch sử',
     'Lược sử loài người từ thời săn bắt hái lượm đến hiện đại.'),
    ('9780393354324', 'Guns, Germs, and Steel', 'Jared Diamond', 'W. W. Norton', 2017, 'Lịch sử',
     'Vì sao các xã hội phát triển với tốc độ khác nhau.'),
    ('9780553296983', 'The Diary of a Young Girl', 'Anne Frank', 'Bantam', 1993, 'Lịch sử',
     'Nhật ký của cô bé Do Thái trong những năm ẩn náu thời chiến.'),
    ('9781101912379', 'The Silk Roads', 'Peter Frankopan', 'Vintage', 2017, 'Lịch sử',
     'Lịch sử thế giới nhìn từ con đường giao thương Đông Tây.'),
    ('9780735211292', 'Atomic Habits', 'James Clear', 'Avery', 2018, 'Kinh tế',
     'Cách xây dựng thói quen tốt bằng những thay đổi nhỏ.'),
    ('9781612680194', 'Rich Dad Poor Dad', 'Robert T. Kiyosaki', 'Plata Publishing', 2017, 'Kinh tế',
     'Những bài học về tiền bạc và tư duy tài chính.'),
    ('9780307887894', 'The Lean Startup', 'Eric Ries', 'Crown Business', 2011, 'Kinh tế',
     'Khởi nghiệp tinh gọn bằng thử nghiệm và học hỏi liên tục.'),
    ('9780066620992', 'Good to Great', 'Jim Collins', 'HarperBusiness', 2001, 'Kinh tế',
     'Điều gì giúp một công ty từ tốt trở thành vĩ đại.'),
    ('9780060731335', 'Freakonomics', 'Steven D. Levitt, Stephen J. Dubner', 'William Morrow Paperbacks', 2009, 'Kinh tế',
     'Giải thích những hiện tượng đời thường bằng kinh tế học.'),
    ('9780857197689', 'The Psychology of Money', 'Morgan Housel', 'Harriman House', 2020, 'Kinh tế',
     'Hành vi và cảm xúc chi phối chuyện tiền bạc ra sao.'),
    ('9780132350884', 'Clean Code', 'Robert C. Martin', 'Prentice Hall', 2008, 'Công nghệ',
     'Nguyên tắc viết mã sạch, dễ đọc và dễ bảo trì.'),
    ('9780135957059', 'The Pragmatic Programmer', 'David Thomas, Andrew Hunt', 'Addison-Wesley', 2019, 'Công nghệ',
     'Kinh nghiệm thực tiễn để trở thành lập trình viên giỏi.'),
    ('9780201633610', 'Design Patterns', 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides', 'Addison-Wesley', 1994, 'Công nghệ',
     'Các mẫu thiết kế hướng đối tượng kinh điển.'),
    ('9780262033848', 'Introduction to Algorithms', 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', 'MIT Press', 2009, 'Công nghệ',
     'Giáo trình thuật toán và cấu trúc dữ liệu.'),
    ('9780134685991', 'Effective Java', 'Joshua Bloch', 'Addison-Wesley', 2018, 'Công nghệ',
     'Các thực hành tốt nhất khi lập trình Java.'),
    ('9780201835953', 'The Mythical Man-Month', 'Frederick P. Brooks Jr.', 'Addison-Wesley', 1995, 'Công nghệ',
     'Những bài học về quản lý dự án phần mềm.');

-- covers ship with the frontend (public/seed-covers). Move books seeded with the old Open Library link; a cover
-- changed by an admin does not match and is left alone
UPDATE books b
JOIN seed_books s ON s.isbn = b.isbn
SET b.cover_url = CONCAT('/seed-covers/', b.isbn, '.jpg'), b.updated_at = UTC_TIMESTAMP(6)
WHERE b.cover_url = CONCAT('https://covers.openlibrary.org/b/isbn/', b.isbn, '-L.jpg?default=false');

-- everything below is only for books that are not there yet
DELETE FROM seed_books WHERE isbn IN (SELECT isbn FROM books WHERE isbn IS NOT NULL);

CREATE TEMPORARY TABLE seed_authors AS
SELECT s.isbn, t.ord - 1 AS sort_order, t.name
FROM seed_books s,
     JSON_TABLE(CONCAT('["', REPLACE(s.author, ', ', '","'), '"]'),
         '$[*]' COLUMNS (ord FOR ORDINALITY, name VARCHAR(255) PATH '$')) t;

INSERT INTO authors (name, created_at, updated_at)
SELECT DISTINCT s.name, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)
FROM seed_authors s
WHERE NOT EXISTS (SELECT 1 FROM authors a WHERE a.name = s.name);

INSERT INTO books (isbn, title, author, publisher, published_year, language, description, cover_url,
                   total_copies, available_copies, created_at, updated_at)
SELECT isbn, title, author, publisher, published_year, 'Tiếng Anh', description,
       CONCAT('/seed-covers/', isbn, '.jpg'),
       3, 3, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)
FROM seed_books;

INSERT INTO book_authors (book_id, author_id, sort_order)
SELECT b.id, a.id, s.sort_order
FROM seed_authors s
JOIN books b ON b.isbn = s.isbn
JOIN authors a ON a.name = s.name;

-- a reused author may be spelled differently from the seed (accents, case): write books.author as the app does
UPDATE books b
JOIN seed_books s ON s.isbn = b.isbn
SET b.author = (SELECT GROUP_CONCAT(a.name ORDER BY ba.sort_order SEPARATOR ', ')
                FROM book_authors ba JOIN authors a ON a.id = ba.author_id
                WHERE ba.book_id = b.id);

INSERT INTO book_genres (book_id, genre_id)
SELECT b.id, g.id
FROM seed_books s
JOIN books b ON b.isbn = s.isbn
JOIN genres g ON g.name = s.genre AND g.parent_id IS NULL;

INSERT INTO book_inventory_events (book_id, changed_by, from_total, to_total, reason, created_at)
SELECT b.id, NULL, 0, b.total_copies, 'CREATED', UTC_TIMESTAMP(6)
FROM seed_books s
JOIN books b ON b.isbn = s.isbn;

DROP TEMPORARY TABLE seed_authors;
DROP TEMPORARY TABLE seed_books;
