	var Mistakes=new Array(),Question=new Array(),AnswerA=new Array(),AnswerB=new Array(),AnswerC=new Array(),strPicture=new Array(),Correct_Answer=new Array(),corAnswrTop=new Array(0,142,230,315);
	var curQuestion=0,TotalQuestions=0,TotalMistakes=0,iMistakes=0,n,kn=32,oTmr1=0,oTmr2=0,dl1='~',dl2='|',bCorrect=false,Estimating=false,bReview=false,blockNext=true,iChoice=0,iCnt=0,iLoadCnt=0;
	var sKays="@qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM.,?:;'( )/+!#$%1234567890-`*_",bLoadComplete=false;
	var prObj=0,objQnr=0,objQstn=0,objAnsA=0,objAnsB=0,objAnsC=0,objMistakes=0,objMessage=0,objNextQuestion=0,objCrctAnswr=0,objLoad=0;
	var MsgTime=1000;
	function choice(obj,id){
		if(Estimating) return;
		if(prObj!=0)prObj.className="notThis";
		obj.className="thisOne";
		prObj=obj;
		iChoice=id;
	}
	function show_beginFrom(){
		curObj=document.getElementById("frm_begin_from");
		document.getElementById("layer1").style.display='block';
		curObj.style.display='block';
		document.getElementById("start_nr").focus();
	}
	function frmOK(){
		var bfrm=document.getElementById("start_nr").value;
		if(bfrm>0){
			if(bfrm>TotalQuestions)bfrm=TotalQuestions;
			curQuestion=bfrm*1-1;
			bReview=false;
			TotalMistakes=0;
			objMistakes.innerHTML=TotalMistakes;
			LoadQuestion();
		}
		HideForm();
	}
	function HideForm(){
		document.getElementById("layer1").style.display='none';
		curObj.style.display='none';
	}
	function show_finish(){
		curObj=document.getElementById("from_finish");
		document.getElementById("layer1").style.display='block';
		curObj.style.display='block';
		document.getElementById("mistakes1").innerHTML=TotalMistakes;
	}
	function hide_msg(){
		window.clearInterval(oTmr1);
		objMessage.style.display='none';
		blockNext=false;
		if(bCorrect){
			next_question();
		}else{
			objCrctAnswr.style.top=corAnswrTop[Correct_Answer[curQuestion]];
			objCrctAnswr.style.display='block';
			objNextQuestion.style.display='block';
		}
	}
	function estimate(){
		document.body.focus();
		if(Estimating)return;
		if(iChoice==0)return;
		Estimating=true;
		bCorrect=false;
		blockNext=true;
		if(Correct_Answer[curQuestion]==iChoice){
			objMessage.className="correct";
			bCorrect=true;
		}else{
			TotalMistakes++;
			Mistakes[TotalMistakes]=curQuestion;
			objMessage.className="mistake";
		}
		if(bReview)
		objMistakes.innerHTML=iMistakes+"/"+TotalMistakes;
		else
		objMistakes.innerHTML=TotalMistakes;
		objMessage.style.display='block';
		oTmr1=window.setInterval("hide_msg()",MsgTime);
	}
	function next_question(){
		if(blockNext) return;
		if(bReview) {
			iCnt++;
			if(iCnt<=iMistakes){
				curQuestion=Mistakes[iCnt];
				LoadQuestion();
			}else{
				show_finish();
			}
		}else{
			curQuestion++;
			if(curQuestion<TotalQuestions){
				LoadQuestion();
			}else{
				show_finish();
			}
		}
	}
	function LoadQuestion(){
		objCrctAnswr.style.display='none';
		prObj.className="notThis";
		iChoice=0;
		objQnr.innerHTML=(curQuestion+1)+".";
		objQstn.innerHTML=Question[curQuestion];
		objAnsA.innerHTML=AnswerA[curQuestion];
		objAnsB.innerHTML=AnswerB[curQuestion];
		objAnsC.innerHTML=AnswerC[curQuestion];
		objNextQuestion.style.display='none';
		Estimating=false;
	}
	function start_again(){
		bReview=false;
		curQuestion=0;
		TotalMistakes=0;
		objMistakes.innerHTML=TotalMistakes;
		HideForm();
		LoadQuestion();
	}
	function mistakes_only(){
		iCnt=0;
		iMistakes=TotalMistakes;
		TotalMistakes=0;
		bReview=true;
		HideForm();
		next_question();
		objMistakes.innerHTML=iMistakes+"/"+TotalMistakes;
	}
	function done(id){
		HideForm();
		window.history.go(-1);
	}
	function init(){
		curQuestion=0;iLoadL=33;iLoadW=200;
		objQnr=document.getElementById("qNmbr");
		objQstn=document.getElementById("qstn");
		objAnsA=document.getElementById("answrA");
		objAnsB=document.getElementById("answrB");
		objAnsC=document.getElementById("answrC");
		objMistakes=document.getElementById("mistakes");
		objMessage=document.getElementById("message");
		objNextQuestion=document.getElementById("nextQuestion");
		objCrctAnswr=document.getElementById("crct_answr");
		objLoad=document.createElement("script");
		objLoad.src=srcurl;document.body.appendChild(objLoad);
		objLoad=document.getElementById("layer2");
		oTmr2=window.setInterval("load_progress()",200);
	}
	function load_progress(){
		if(iLoadCnt<18){
			iLoadCnt++;
			objLoad.style.left=33+iLoadCnt*11;
			objLoad.style.width=200-iLoadCnt*11;
		}else{
			window.clearInterval(oTmr2);
			if(bLoadComplete)loaded();
			oTmr2=0;
		}
	}
	function loaded(){
		document.getElementById("layer1").style.display='none';
		document.getElementById("frm_loading").style.display='none';
		objLoad=0;
		LoadQuestion();
	}
	function loading_error(){
		document.getElementById("frm_loading").innerHTML='<img src="imgs2/busy.gif" class="btns" onclick="done()">'
	}
	function keyEvent(e){
		var code=window.event?event.keyCode:e.which;
		if(code==8 || code==9 || code==46){
			return true;
		}
		if((code>47 && code<58) || (code>95 && code<106)){
			return true;
		}else{
			return false;
		}
		return true;
	}
	document.onselectstart=function(){return false;};