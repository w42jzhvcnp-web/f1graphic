# uso: bash monta.sh LAVORO USCITA.mp4
ffmpeg -v error -y -framerate 30 -i $1/fr/%05d.jpg -i $1/audio.wav -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709" -af loudnorm=I=-15:TP=-1.5 -ar 44100 -c:v libx264 -preset medium -crf 20 -c:a aac -b:a 192k -shortest -movflags +faststart $2
