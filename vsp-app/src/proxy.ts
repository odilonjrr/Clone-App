import { NextResponse, type NextRequest } from "next/server";

// Se APP_PASSWORD estiver definida, pede usuário/senha (Basic Auth) em todo o app.
// Sem ela, o app fica aberto — use assim só no seu computador.
export function proxy(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();
  const header = request.headers.get("authorization") || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = atob(encoded);
    const pass = decoded.slice(decoded.indexOf(":") + 1);
    if (pass === password) return NextResponse.next();
  }
  return new NextResponse("Autenticação necessária", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Semeador"' },
  });
}

// Ícones e manifesto ficam públicos: o navegador os busca sem enviar a senha.
export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon|manifest.webmanifest).*)" };
