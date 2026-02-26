import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { db } from "@/lib/db";
import jwt from "jsonwebtoken";

const MAX_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutos

interface User {
  id: number;
  email: string;
  password: string;
  role: "admin" | "medico";
  attempts: number;
  lock_until: number | null;
  last_login: Date | null;
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email y contraseña requeridos" },
        { status: 400 }
      );
    }

    const [rows] = await db.execute(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    const users = rows as User[];

    // 🔐 No revelar si el usuario existe o no
    if (users.length === 0) {
      return NextResponse.json(
        { error: "Credenciales inválidas" },
        { status: 401 }
      );
    }

    const user = users[0];

    // 🔒 Verificar si está bloqueado
    if (user.lock_until && Date.now() < Number(user.lock_until)) {
      const remaining = Math.ceil(
        (Number(user.lock_until) - Date.now()) / 60000
      );

      return NextResponse.json(
        { error: `Cuenta bloqueada. Intenta nuevamente en ${remaining} minutos.` },
        { status: 403 }
      );
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      const attempts = user.attempts + 1;

      if (attempts >= MAX_ATTEMPTS) {
        await db.execute(
          "UPDATE users SET attempts = ?, lock_until = ? WHERE id = ?",
          [attempts, Date.now() + LOCK_TIME, user.id]
        );
      } else {
        await db.execute(
          "UPDATE users SET attempts = ? WHERE id = ?",
          [attempts, user.id]
        );
      }

      return NextResponse.json(
        { error: "Credenciales inválidas" },
        { status: 401 }
      );
    }

    // 🔓 Login correcto → resetear intentos
    await db.execute(
      "UPDATE users SET attempts = 0, lock_until = NULL, last_login = NOW() WHERE id = ?",
      [user.id]
    );

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        email: user.email,
      },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" }
    );

    const response = NextResponse.json({
      message: "Login exitoso",
    });

    response.cookies.set({
      name: "token",
      value: token,
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });

    return response;

  } catch (error) {
    console.error("Error en login:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}