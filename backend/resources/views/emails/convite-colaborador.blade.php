<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Convite para {{ $tenant->name }}</title>
    <style>
        body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 8px; overflow: hidden; }
        .header { background: #1a1a2e; padding: 32px; text-align: center; }
        .header h1 { color: #ffffff; margin: 0; font-size: 24px; }
        .body { padding: 32px; color: #333333; }
        .body p { line-height: 1.6; margin: 0 0 16px; }
        .btn { display: inline-block; background: #6c63ff; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 6px; font-weight: bold; margin-top: 8px; }
        .footer { background: #f4f4f4; padding: 16px 32px; text-align: center; color: #999999; font-size: 12px; }
        .warning { font-size: 13px; color: #777777; margin-top: 24px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Feirafy</h1>
        </div>
        <div class="body">
            <p>Olá!</p>
            <p>
                Você foi convidado para fazer parte da equipe da loja
                <strong>{{ $tenant->name }}</strong> como
                <strong>{{ $invitation->role === 'tenant_owner' ? 'Proprietário' : 'Colaborador' }}</strong>.
            </p>
            <p>Clique no botão abaixo para criar sua conta e aceitar o convite:</p>
            <a href="{{ $inviteUrl }}" class="btn">Aceitar convite</a>
            <p class="warning">
                Este convite expira em {{ $invitation->expires_at->format('d/m/Y \à\s H:i') }}.
                Se você não esperava este e-mail, pode ignorá-lo com segurança.
            </p>
        </div>
        <div class="footer">
            &copy; {{ date('Y') }} Feirafy — A Feira da Madrugada agora online
        </div>
    </div>
</body>
</html>
