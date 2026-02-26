import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { writeLog } from "@/lib/logger";
import { NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password, role } = body;

    if (!email || !password || password.length < 8) {
      return NextResponse.json(
        { error: "Datos inválidos. Mínimo 8 caracteres." },
        { status: 400 }
      );
    }

    // Tipado correcto
    const [rows] = await db.query<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (rows.length > 0) {
      return NextResponse.json(
        { error: "Usuario ya existe" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO users (email, password, role) VALUES (?, ?, ?)",
      [email, hashedPassword, role || "medico"]
    );

    writeLog("REGISTER_SUCCESS", email);

    return NextResponse.json({
      message: "Usuario registrado correctamente",
    });

  } catch (error) {
    console.error("Error en registro:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}