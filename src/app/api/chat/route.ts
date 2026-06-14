import { GoogleGenerativeAI, Part } from '@google/generative-ai';
import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// Khởi tạo Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Hàm tiện ích để làm sạch output từ LLM (đôi khi trả về markdown ```json ... ```)
function parseLLMResponse(text: string) {
  try {
    const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    throw new Error('Không thể phân tích phản hồi từ AI');
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 });
    }

    const { message, imageBase64 } = await req.json();

    if (!message && !imageBase64) {
      return NextResponse.json({ error: 'Cần có tin nhắn hoặc hình ảnh hóa đơn' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Thiếu cấu hình GEMINI_API_KEY trong file .env' },
        { status: 500 }
      );
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const promptText = `
Bạn là một trợ lý quản lý tài chính cá nhân. Nhiệm vụ của bạn là phân tích tin nhắn người dùng hoặc hình ảnh hóa đơn để trích xuất ra một JSON object có cấu trúc như sau:
{
  "amount": (số tiền kiểu number, dương, không có dấu phân cách. Ví dụ: 50k = 50000),
  "category": (chỉ được phép lấy MỘT TRONG CÁC GIÁ TRỊ SAU: "Food", "Transport", "Shopping", "Utilities", "Entertainment", "Salary", "Gift", "Other"),
  "type": (chỉ được nhận 1 trong 2 giá trị: "income" hoặc "expense"),
  "note": (lời giải thích ngắn gọn bằng tiếng Việt)
}

Chỉ trả về DUY NHẤT một chuỗi JSON hợp lệ, không có thêm bất kỳ text hay định dạng markdown nào khác.
Ví dụ:
User: "Nay ăn phở bò 45k"
AI: {"amount": 45000, "category": "Food", "type": "expense", "note": "Ăn phở bò"}

User: "Đổ xăng xe 60 ngàn"
AI: {"amount": 60000, "category": "Transport", "type": "expense", "note": "Đổ xăng"}

Bây giờ hãy phân tích thông tin sau của người dùng:
${message ? `Tin nhắn: "${message}"` : 'Người dùng đã tải lên một hình ảnh hóa đơn.'}
`;

    const parts: Part[] = [{ text: promptText }];

    if (imageBase64) {
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      // Xác định mimeType từ chuỗi base64 ban đầu (nếu có), mặc định jpeg
      const mimeMatch = imageBase64.match(/^data:(image\/\w+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      
      parts.push({
        inlineData: {
          data: base64Data,
          mimeType: mimeType
        }
      });
    }

    const result = await model.generateContent(parts);
    const response = await result.response;
    const text = response.text();
    
    const data = parseLLMResponse(text);

    // Tìm Category ID từ Database (thêm lọc theo user_id hoặc public category - tạm coi user_id là chính)
    const { data: catData } = await supabase
      .from('categories')
      .select('id')
      .ilike('name', data.category)
      // Mặc định, RLS sẽ tự động chỉ lấy categories của user này
      .single();

    let categoryId = catData?.id;

    // Nếu category không tồn tại, tạo mới
    if (!categoryId) {
      const { data: newCat, error: newCatErr } = await supabase
        .from('categories')
        .insert([{ 
          name: data.category || 'Other', 
          type: data.type, 
          icon: '💵',
          user_id: user.id
        }])
        .select('id')
        .single();
      
      if (!newCatErr && newCat) {
        categoryId = newCat.id;
      }
    }

    const { error } = await supabase
      .from('transactions')
      .insert([
        {
          amount: data.type === 'expense' ? -data.amount : data.amount,
          category_id: categoryId,
          note: data.note,
          type: data.type,
          user_id: user.id
        }
      ]);

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error: unknown) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Lỗi server nội bộ' },
      { status: 500 }
    );
  }
}
