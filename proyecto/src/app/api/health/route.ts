import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'govquality-pe',
    timestamp: new Date().toISOString(),
  });
}
