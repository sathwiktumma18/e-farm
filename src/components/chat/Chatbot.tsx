import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MessageCircle, X, Send, Bot } from "lucide-react";

interface Message {
  id: number;
  text: string;
  isBot: boolean;
  options?: string[];
}

const initialMessages: Message[] = [
  {
    id: 1,
    text: "Hello! 👋 Welcome to E-Farm. How can I help you today?",
    isBot: true,
    options: [
      "How to register?",
      "How to place an order?",
      "Payment queries",
      "Contact support",
    ],
  },
];

const botResponses: Record<string, { text: string; options?: string[] }> = {
  "How to register?": {
    text: "To register on E-Farm:\n\n1️⃣ Click 'Get Started' or 'Register'\n2️⃣ Choose your role (Farmer or Buyer)\n3️⃣ Fill in your details (name, email, phone)\n4️⃣ Verify your email/phone\n5️⃣ Complete your profile\n\nNeed more help?",
    options: ["Farmer registration", "Buyer registration", "Back to main menu"],
  },
  "How to place an order?": {
    text: "Placing an order is easy:\n\n1️⃣ Browse products or search for items\n2️⃣ Click 'Add to Cart' on products you want\n3️⃣ Go to your cart and review items\n4️⃣ Proceed to checkout\n5️⃣ Enter delivery address\n6️⃣ Complete payment\n\nYour order will be confirmed!",
    options: ["Payment methods", "Track my order", "Back to main menu"],
  },
  "Payment queries": {
    text: "We accept multiple payment methods:\n\n💳 Credit/Debit Cards\n📱 UPI (Google Pay, PhonePe, Paytm)\n🏦 Net Banking\n💵 Cash on Delivery (select areas)\n\nAll payments are secure and encrypted.",
    options: ["Payment failed?", "Refund policy", "Back to main menu"],
  },
  "Contact support": {
    text: "You can reach us through:\n\n📧 Email: support@efarm.com\n📞 Phone: +91 1800-XXX-XXXX\n💬 Chat: Available 9 AM - 9 PM\n\nOur team typically responds within 24 hours.",
    options: ["Email support", "Call support", "Back to main menu"],
  },
  "Farmer registration": {
    text: "As a farmer, you'll need:\n\n📋 Valid ID proof\n📍 Farm location details\n📱 Phone number for verification\n🏦 Bank details for payments\n\nOnce verified, you can start listing products!",
    options: ["How to add products?", "Back to main menu"],
  },
  "Buyer registration": {
    text: "As a buyer, you'll need:\n\n📱 Phone number or email\n📍 Delivery address\n\nThat's it! Start shopping right away after registration.",
    options: ["How to place an order?", "Back to main menu"],
  },
  "Back to main menu": {
    text: "What else can I help you with?",
    options: [
      "How to register?",
      "How to place an order?",
      "Payment queries",
      "Contact support",
    ],
  },
  default: {
    text: "I'm not sure about that. Let me connect you with the right information.",
    options: [
      "How to register?",
      "How to place an order?",
      "Payment queries",
      "Contact support",
    ],
  },
};

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState("");

  const handleOptionClick = (option: string) => {
    // Add user message
    const userMessage: Message = {
      id: messages.length + 1,
      text: option,
      isBot: false,
    };
    
    // Get bot response
    const response = botResponses[option] || botResponses.default;
    const botMessage: Message = {
      id: messages.length + 2,
      text: response.text,
      isBot: true,
      options: response.options,
    };
    
    setMessages([...messages, userMessage, botMessage]);
  };

  const handleSend = () => {
    if (!inputValue.trim()) return;
    
    const userMessage: Message = {
      id: messages.length + 1,
      text: inputValue,
      isBot: false,
    };
    
    // Simple keyword matching
    let responseKey = "default";
    const lowerInput = inputValue.toLowerCase();
    
    if (lowerInput.includes("register") || lowerInput.includes("sign up")) {
      responseKey = "How to register?";
    } else if (lowerInput.includes("order") || lowerInput.includes("buy")) {
      responseKey = "How to place an order?";
    } else if (lowerInput.includes("pay") || lowerInput.includes("payment")) {
      responseKey = "Payment queries";
    } else if (lowerInput.includes("contact") || lowerInput.includes("support") || lowerInput.includes("help")) {
      responseKey = "Contact support";
    }
    
    const response = botResponses[responseKey];
    const botMessage: Message = {
      id: messages.length + 2,
      text: response.text,
      isBot: true,
      options: response.options,
    };
    
    setMessages([...messages, userMessage, botMessage]);
    setInputValue("");
  };

  return (
    <>
      {/* Chat Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-hero-gradient shadow-elevated flex items-center justify-center hover:scale-110 transition-transform duration-300 ${
          isOpen ? "hidden" : ""
        }`}
      >
        <MessageCircle className="w-6 h-6 text-primary-foreground" />
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-48px)] bg-card rounded-2xl shadow-elevated overflow-hidden animate-scale-in">
          {/* Header */}
          <div className="bg-hero-gradient p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="text-primary-foreground">
                <h3 className="font-semibold">E-Farm Support</h3>
                <p className="text-xs text-primary-foreground/70">Online • Ready to help</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-primary-foreground/70 hover:text-primary-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="h-80 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.isBot ? "justify-start" : "justify-end"}`}>
                <div className={`max-w-[85%] ${message.isBot ? "" : ""}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 ${
                      message.isBot
                        ? "bg-muted text-foreground rounded-bl-sm"
                        : "bg-primary text-primary-foreground rounded-br-sm"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-line">{message.text}</p>
                  </div>
                  
                  {/* Options */}
                  {message.options && message.isBot && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {message.options.map((option) => (
                        <button
                          key={option}
                          onClick={() => handleOptionClick(option)}
                          className="text-xs px-3 py-1.5 rounded-full border border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 rounded-full bg-muted border-0 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <Button
                onClick={handleSend}
                size="icon"
                className="rounded-full"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;
