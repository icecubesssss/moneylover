import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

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
    const { message } = await req.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Thiếu cấu hình GEMINI_API_KEY trong file .env' },
        { status: 500 }
      );
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const prompt = `
Bạn là một trợ lý quản lý tài chính cá nhân. Nhiệm vụ của bạn là phân tích tin nhắn người dùng và trích xuất ra một JSON object có cấu trúc như sau:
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

User: "Lương tháng này 15 triệu"
AI: {"amount": 15000000, "category": "Salary", "type": "income", "note": "Lương tháng"}

Bây giờ hãy phân tích tin nhắn sau của người dùng:
"${message}"
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    const data = parseLLMResponse(text);

    // Tìm Category ID từ Database
    const { data: catData } = await supabase
      .from('categories')
      .select('id')
      .ilike('name', data.category)
      .single();

    let categoryId = catData?.id;

    // Nếu category không tồn tại, tạo mới
    if (!categoryId) {
      const { data: newCat, error: newCatErr } = await supabase
        .from('categories')
        .insert([{ name: data.category || 'Other', type: data.type, icon: '💵' }])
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
          type: data.type
          // user_id: Lấy từ auth context sau khi có Đăng nhập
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
