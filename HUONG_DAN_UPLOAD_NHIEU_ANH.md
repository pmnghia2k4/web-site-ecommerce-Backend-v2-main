# Hướng Dẫn Upload Nhiều Ảnh Cùng Lúc

Tài liệu này giải thích các cách xử lý upload nhiều ảnh cùng lúc trong hệ thống.

---

## 📋 Tổng Quan

Hiện tại có **3 cách** để xử lý upload nhiều ảnh:

1. **Upload nhiều ảnh, chọn một làm avatar** - Dùng `upload.array()`
2. **Upload nhiều ảnh với field names khác nhau** - Dùng `upload.fields()`
3. **Upload nhiều ảnh vào gallery/profile photos** - Dùng `upload.array()` + lưu vào bảng riêng

---

## 🔧 Cách 1: Upload Nhiều Ảnh, Chọn Một Làm Avatar

### **Mục đích:**
User upload nhiều ảnh cùng lúc, sau đó chọn một ảnh làm avatar chính.

### **Cách hoạt động:**

**1. Route:**
```javascript
// Upload nhiều ảnh và chọn một làm avatar (tối đa 5 ảnh)
router.put('/:id/avatar/multiple', upload.array('avatars', 5), userController.updateAvatarMultiple);
```

**Giải thích:**
- **`upload.array('avatars', 5)`**: 
  - Nhận nhiều file với cùng field name `avatars`
  - Tối đa 5 file
  - Kết quả: `req.files` là một **array**

**2. Controller:**
```javascript
exports.updateAvatarMultiple = async (req, res) => {
  // req.files là array: [file1, file2, file3, ...]
  const selectedIndex = parseInt(req.body.selectedIndex) || 0; // Mặc định chọn ảnh đầu tiên
  
  // Lấy ảnh được chọn
  const selectedFile = req.files[selectedIndex];
  const avatarUrl = `/uploads/${selectedFile.filename}`;
  
  // Lưu avatar_url vào database
  const updatedUser = await UserModel.updateUser(userId, { avatar_url: avatarUrl });
  
  // Trả về tất cả ảnh đã upload
  const uploadedUrls = req.files.map(file => `/uploads/${file.filename}`);
}
```

**3. Test với Postman:**

- **Method:** `PUT`
- **URL:** `http://localhost:3000/api/v1/users/1/avatar/multiple`
- **Headers:**
  - `Authorization: Bearer <TOKEN>`
- **Body (form-data):**
  - `avatars` (File) - Chọn file 1
  - `avatars` (File) - Chọn file 2
  - `avatars` (File) - Chọn file 3
  - `selectedIndex` (Text) - `0` (chọn ảnh đầu tiên), `1` (ảnh thứ 2), ...

**Response:**
```json
{
  "success": true,
  "message": "Upload 3 ảnh thành công, đã chọn ảnh thứ 1 làm avatar",
  "data": {
    "user": {
      "id": 1,
      "avatar_url": "/uploads/1733149654321-image1.png",
      ...
    },
    "uploadedImages": [
      "/uploads/1733149654321-image1.png",
      "/uploads/1733149654322-image2.png",
      "/uploads/1733149654323-image3.png"
    ],
    "selectedAvatar": "/uploads/1733149654321-image1.png",
    "selectedIndex": 0
  }
}
```

---

## 🔧 Cách 2: Upload Nhiều Ảnh Với Field Names Khác Nhau

### **Mục đích:**
Upload nhiều ảnh với các mục đích khác nhau (ví dụ: avatar, cover photo, profile photos).

### **Cách hoạt động:**

**1. Route:**
```javascript
router.put('/:id/photos', upload.fields([
  { name: 'avatar', maxCount: 1 },
  { name: 'cover', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), userController.updatePhotos);
```

**Giải thích:**
- **`upload.fields()`**: Nhận nhiều field names khác nhau
  - `avatar`: Tối đa 1 file
  - `cover`: Tối đa 1 file
  - `gallery`: Tối đa 10 files
- Kết quả: `req.files` là một **object**:
  ```javascript
  {
    avatar: [file1],
    cover: [file2],
    gallery: [file3, file4, file5]
  }
  ```

**2. Controller mẫu:**
```javascript
exports.updatePhotos = async (req, res) => {
  const userId = req.params.id;
  
  // req.files là object với các keys là field names
  const avatarFile = req.files.avatar ? req.files.avatar[0] : null;
  const coverFile = req.files.cover ? req.files.cover[0] : null;
  const galleryFiles = req.files.gallery || [];
  
  const updates = {};
  
  if (avatarFile) {
    updates.avatar_url = `/uploads/${avatarFile.filename}`;
  }
  
  if (coverFile) {
    updates.cover_url = `/uploads/${coverFile.filename}`;
  }
  
  if (galleryFiles.length > 0) {
    updates.gallery_urls = galleryFiles.map(f => `/uploads/${f.filename}`);
  }
  
  const updatedUser = await UserModel.updateUser(userId, updates);
  
  res.json({
    success: true,
    message: 'Cập nhật ảnh thành công',
    data: UserModel.sanitizeUser(updatedUser)
  });
};
```

**3. Test với Postman:**

- **Method:** `PUT`
- **URL:** `http://localhost:3000/api/v1/users/1/photos`
- **Body (form-data):**
  - `avatar` (File) - Chọn 1 file
  - `cover` (File) - Chọn 1 file
  - `gallery` (File) - Chọn nhiều file (giữ Ctrl để chọn nhiều)

---

## 🔧 Cách 3: Upload Nhiều Ảnh Vào Gallery/Profile Photos

### **Mục đích:**
Upload nhiều ảnh vào gallery của user, lưu vào bảng riêng hoặc JSON array.

### **Cách hoạt động:**

**1. Tạo bảng `user_photos` (nếu chưa có):**
```sql
CREATE TABLE IF NOT EXISTS user_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  photo_url TEXT NOT NULL,
  photo_type TEXT DEFAULT 'gallery', -- 'gallery', 'avatar', 'cover'
  display_order INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**2. Route:**
```javascript
router.post('/:id/photos/gallery', upload.array('photos', 20), userController.addGalleryPhotos);
router.get('/:id/photos/gallery', userController.getGalleryPhotos);
router.delete('/:id/photos/:photoId', userController.deletePhoto);
```

**3. Controller mẫu:**
```javascript
exports.addGalleryPhotos = async (req, res) => {
  try {
    const userId = req.params.id;
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng upload ít nhất một ảnh'
      });
    }
    
    // Lưu từng ảnh vào database
    const photos = req.files.map((file, index) => ({
      user_id: userId,
      photo_url: `/uploads/${file.filename}`,
      photo_type: 'gallery',
      display_order: index,
      created_at: new Date().toISOString()
    }));
    
    // Insert vào database (cần tạo model method)
    const savedPhotos = await PhotoModel.createMultiple(photos);
    
    res.json({
      success: true,
      message: `Đã thêm ${savedPhotos.length} ảnh vào gallery`,
      data: savedPhotos
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể thêm ảnh',
      error: error.message
    });
  }
};
```

---

## 📊 So Sánh Các Cách

| Cách | Multer Method | req.files Type | Use Case |
|------|---------------|----------------|----------|
| **Cách 1** | `upload.array('field', max)` | `Array` | Upload nhiều ảnh cùng loại, chọn một |
| **Cách 2** | `upload.fields([...])` | `Object` | Upload nhiều loại ảnh khác nhau |
| **Cách 3** | `upload.array('field', max)` | `Array` | Upload vào gallery, lưu vào DB riêng |

---

## 🔍 Chi Tiết Kỹ Thuật

### **1. `upload.single('field')` - 1 file**
```javascript
// Route
router.put('/:id/avatar', upload.single('avatar'), controller);

// Controller
const file = req.file; // Object
const filename = req.file.filename;
```

### **2. `upload.array('field', max)` - Nhiều file cùng field**
```javascript
// Route
router.put('/:id/avatar/multiple', upload.array('avatars', 5), controller);

// Controller
const files = req.files; // Array
files.forEach(file => {
  console.log(file.filename);
});
```

### **3. `upload.fields([...])` - Nhiều file, nhiều fields**
```javascript
// Route
router.put('/:id/photos', upload.fields([
  { name: 'avatar', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), controller);

// Controller
const avatarFile = req.files.avatar[0]; // Array
const galleryFiles = req.files.gallery; // Array
```

### **4. `upload.any()` - Nhận bất kỳ field nào**
```javascript
// Route
router.put('/:id/photos', upload.any(), controller);

// Controller
const files = req.files; // Array (tất cả files)
```

---

## ⚠️ Lưu Ý Quan Trọng

1. **Giới hạn số lượng file:**
   - Luôn set `maxCount` để tránh upload quá nhiều file
   - Ví dụ: `upload.array('photos', 20)` - tối đa 20 file

2. **Giới hạn kích thước:**
   - Đã set trong `upload.js`: `limits: { fileSize: 5 * 1024 * 1024 }` (5MB/file)
   - Tổng kích thước = số file × 5MB

3. **Validation:**
   - Kiểm tra `req.files` hoặc `req.file` trước khi xử lý
   - Kiểm tra số lượng file không vượt quá giới hạn

4. **Error Handling:**
   - Multer sẽ throw error nếu file quá lớn hoặc sai định dạng
   - Cần có error handler middleware

5. **API Gateway:**
   - Route upload nhiều ảnh cũng cần dùng `avatarProxy` (không dùng `proxyHelper`)

---

## 🧪 Test Cases

### **Test Case 1: Upload 3 ảnh, chọn ảnh thứ 2**
```
PUT /api/v1/users/1/avatar/multiple
Body:
  - avatars: file1.jpg
  - avatars: file2.jpg
  - avatars: file3.jpg
  - selectedIndex: 1
```

### **Test Case 2: Upload avatar + cover + gallery**
```
PUT /api/v1/users/1/photos
Body:
  - avatar: avatar.jpg
  - cover: cover.jpg
  - gallery: photo1.jpg
  - gallery: photo2.jpg
```

### **Test Case 3: Upload 0 file (error)**
```
PUT /api/v1/users/1/avatar/multiple
Body: (empty)
Expected: 400 Bad Request
```

---

## 📝 Tóm Tắt

- **`upload.single()`**: 1 file → `req.file`
- **`upload.array()`**: Nhiều file cùng field → `req.files` (array)
- **`upload.fields()`**: Nhiều file, nhiều fields → `req.files` (object)
- **`upload.any()`**: Bất kỳ file nào → `req.files` (array)

Chọn cách phù hợp với use case của bạn!

