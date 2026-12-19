using System.Net;
using System.Net.Mail;
using UniFind.API.Services.Interfaces;

namespace UniFind.API.Services.Implementations
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        public async Task SendEmailAsync(string toEmail, string subject, string htmlBody)
        {
            var smtp = _configuration.GetSection("SmtpSettings");
            bool enabled = bool.TryParse(smtp["Enabled"], out var isEnabled) && isEnabled;
            var host = smtp["Host"] ?? "smtp.gmail.com";
            int port = int.TryParse(smtp["Port"], out var p) ? p : 587;
            var username = smtp["Username"];
            var password = smtp["Password"];
            var fromEmail = smtp["FromEmail"] ?? "noreply@unifind.edu.vn";
            var fromName = smtp["FromName"] ?? "UniFind Campus Lost & Found";

            if (!enabled || string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
            {
                _logger.LogInformation("[SMTP Simulation] To: {Email} | Subject: {Subject}", toEmail, subject);
                return;
            }

            try
            {
                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(username, password),
                    EnableSsl = true
                };

                var mail = new MailMessage
                {
                    From = new MailAddress(fromEmail, fromName),
                    Subject = subject,
                    Body = htmlBody,
                    IsBodyHtml = true
                };
                mail.To.Add(toEmail);

                await client.SendMailAsync(mail);
                _logger.LogInformation("[SMTP Sent] To: {Email} | Subject: {Subject}", toEmail, subject);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[SMTP Error] Failed to send email to {Email}", toEmail);
            }
        }
    }
}
