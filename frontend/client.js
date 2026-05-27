let stompClient;

let webcamPeer;
let screenPeer;

const webcamVideo = document.getElementById("webcamVideo");
const screenVideo = document.getElementById("screenVideo");

document.getElementById("startBtn")
.addEventListener("click", startStreaming);

async function startStreaming() {

    connectSocket();

    const webcamStream =
        await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
        });

    const screenStream =
        await navigator.mediaDevices.getDisplayMedia({
            video: true
        });

    webcamVideo.srcObject = webcamStream;
    screenVideo.srcObject = screenStream;

    const stampedWebcam =
        await addTimestamp(webcamStream);

    const stampedScreen =
        await addTimestamp(screenStream);

    createWebcamPeer(stampedWebcam);

    createScreenPeer(stampedScreen);
}

function connectSocket() {

    const socket = new SockJS(
        'http://localhost:8080/signal'
    );

    stompClient = Stomp.over(socket);

    stompClient.connect({}, () => {

        stompClient.subscribe(
            '/topic/messages',
            async (message) => {

                const msg = JSON.parse(message.body);

                handleSignal(msg);
            }
        );
    });
}

async function addTimestamp(stream) {

    const video = document.createElement("video");

    video.srcObject = stream;

    await video.play();

    const canvas = document.createElement("canvas");

    canvas.width = 640;
    canvas.height = 480;

    const ctx = canvas.getContext("2d");

    setInterval(() => {

        ctx.drawImage(video, 0, 0, 640, 480);

        ctx.fillStyle = "red";

        ctx.font = "30px Arial";

        const time =
            new Date().toLocaleTimeString();

        ctx.fillText(time, 20, 40);

    }, 1000 / 30);

    return canvas.captureStream(30);
}

function createWebcamPeer(stream) {

    webcamPeer = new RTCPeerConnection({

        iceServers: [
            {
                urls:
                'stun:stun.l.google.com:19302'
            }
        ]
    });

    stream.getTracks().forEach(track => {

        webcamPeer.addTrack(track, stream);
    });

    webcamPeer.onicecandidate = (event) => {

        if (event.candidate) {

            sendMessage({
                type: "webcam-candidate",
                data: JSON.stringify(event.candidate)
            });
        }
    };

    createOffer(webcamPeer, "webcam-offer");
}

function createScreenPeer(stream) {

    screenPeer = new RTCPeerConnection({

        iceServers: [
            {
                urls:
                'stun:stun.l.google.com:19302'
            }
        ]
    });

    stream.getTracks().forEach(track => {

        screenPeer.addTrack(track, stream);
    });

    screenPeer.onicecandidate = (event) => {

        if (event.candidate) {

            sendMessage({
                type: "screen-candidate",
                data: JSON.stringify(event.candidate)
            });
        }
    };

    createOffer(screenPeer, "screen-offer");
}

async function createOffer(peer, type) {

    const offer = await peer.createOffer();

    await peer.setLocalDescription(offer);

    sendMessage({
        type: type,
        data: JSON.stringify(offer)
    });
}

function sendMessage(msg) {

    stompClient.send(
        "/app/signal",
        {},
        JSON.stringify(msg)
    );
}

async function handleSignal(msg) {

    if (msg.type === "webcam-answer") {

        await webcamPeer.setRemoteDescription(
            JSON.parse(msg.data)
        );
    }

    if (msg.type === "screen-answer") {

        await screenPeer.setRemoteDescription(
            JSON.parse(msg.data)
        );
    }
}