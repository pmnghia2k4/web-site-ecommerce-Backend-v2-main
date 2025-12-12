const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname,'..','data', 'admin_service.db');

const db = new sqlite3.Database(DB_PATH,(err) => {
    if (err) {
        console.error('❌ không thể kết nối đến admin_service.db:',err.message);
        return;
    }
    console.log('✅ Đã kết nối đến admin_service.db');

    db.serialize(() => {
        db.run('PRAGMA foreign_keys = ON;');
        // bỏ display_position khỏi bảng banners

        db.run(`
          CREATE TABLE IF NOT EXISTS banners (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            description TEXT,
            image_url TEXT NOT NULL,
            link TEXT,
            link_type TEXT DEFAULT 'none',  -- 'product', 'category', 'external', 'none'
            status TEXT DEFAULT 'active',    -- 'active', 'inactive',
            display_position TEXT DEFAULT 'homepage_hero',  -- 'homepage_hero', 'homepage_middle', 'category_top', 'sidebar'
            sort_order INTEGER DEFAULT 0,
            start_date DATE ,
            end_date DATE ,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        db.run(`CREATE INDEX IF NOT EXISTS idx_banners_status ON banners(status)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_banners_display_position ON banners(display_position)`);

        db.run(`
          CREATE TABLE IF NOT EXISTS search_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,  -- NULL nếu là guest
            search_keyword TEXT NOT NULL,
            results_count INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        db.run(`CREATE INDEX IF NOT EXISTS idx_search_history_user ON search_history(user_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_search_history_keyword ON search_history(search_keyword)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_search_history_created ON search_history(created_at)`);

        db.run(`
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                report_type TEXT NOT NULL,  -- 'sales', 'products', 'users', 'payment', 'inventory'
                period_start DATE,
                period_end DATE,
                total_orders INTEGER DEFAULT 0,
                total_revenue REAL DEFAULT 0,
                total_discount REAL DEFAULT 0,
                average_order_value REAL DEFAULT 0,
                total_customers INTEGER DEFAULT 0,
                new_customers INTEGER DEFAULT 0,
                generated_by INTEGER,  -- user_id (reference)
                generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        db.run(`CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_reports_generated_by ON reports(generated_by)`);
    })
})

module.exports = db;