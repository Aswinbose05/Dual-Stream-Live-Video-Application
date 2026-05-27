let stompClient;

let webcamPeer;
let screenPeer;

const hostWebcam =
    document.getElementById("hostWebcam");

const hostScreen =
    document.getElementById("hostScreen");

connectSocket();

function connectSocket() {

    const socket = new SockJS(
        'http://localhost:8080/signal'
    );

    stompClient = Stomp.over(socket);

    stompClient.connect({}, () => {

        stompClient.subscribe(
            '/topic/messages',
            async (message) => {

                const msg =
                    JSON.parse(message.body);

                handleSignal(msg);
            }
        );
    });
}

async function handleSignal(msg) {

    if (msg.type === "webcam-offer") {

        webcamPeer =
            createPeer(hostWebcam);

        await webcamPeer.setRemoteDescription(
            JSON.parse(msg.data)
        );

        const answer =
            await webcamPeer.createAnswer();

        await webcamPeer
            .setLocalDescription(answer);

        sendMessage({
            type: "webcam-answer",
            data: JSON.stringify(answer)
        });
    }

    if (msg.type === "screen-offer") {

        screenPeer =
            createPeer(hostScreen);

        await screenPeer.setRemoteDescription(
            JSON.parse(msg.data)
        );

        const answer =
            await screenPeer.createAnswer();

        await screenPeer
            .setLocalDescription(answer);

        sendMessage({
            type: "screen-answer",
            data: JSON.stringify(answer)
        });
    }
}

function createPeer(videoElement) {

    const peer = new RTCPeerConnection({

        iceServers: [
            {
                urls:
                'stun:stun.l.google.com:19302'
            }
        ]
    });

    peer.ontrack = (event) => {

        videoElement.srcObject =
            event.streams[0];
    };

    return peer;
}

function sendMessage(msg) {

    stompClient.send(
        "/app/signal",
        {},
        JSON.stringify(msg)
    );
}