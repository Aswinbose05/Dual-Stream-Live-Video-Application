package com.example.streaming.controller;

import com.example.streaming.model.SignalMessage;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

@Controller
public class SignalController {

    @MessageMapping("/signal")
    @SendTo("/topic/messages")
    public SignalMessage signal(SignalMessage message) {

        return message;
    }
}